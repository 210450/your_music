import { spawn, spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = path.join(rootDir, 'output', 'playwright', 'route-audit')
const screenshotDir = path.join(outputDir, 'screenshots')
const browserRunner = path.join(rootDir, 'scripts', 'page-route-audit.browser.js')
const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js')
const npxCommand = process.platform === 'win32' ? 'npx.cmd' : 'npx'
const sessionName = `your-music-route-audit-${Date.now()}`

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.unref()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

async function waitForServer(url, timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs
  let lastError = ''

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url)
      if (response.ok) return
      lastError = `HTTP ${response.status}`
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }

    await new Promise((resolve) => setTimeout(resolve, 250))
  }

  throw new Error(`本地服务未能在 ${timeoutMs}ms 内就绪：${lastError}`)
}

function runCli(args, options = {}) {
  const commandArgs = [
    '--yes',
    '--package',
    '@playwright/cli',
    'playwright-cli',
    `-s=${sessionName}`,
    ...args,
  ]
  const result = spawnSync(npxCommand, commandArgs, {
    cwd: outputDir,
    encoding: 'utf8',
    env: process.env,
    maxBuffer: 20 * 1024 * 1024,
    shell: process.platform === 'win32',
    windowsHide: true,
    ...options,
  })

  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(
      [
        `Playwright CLI 执行失败：${args.join(' ')}`,
        result.stdout?.trim(),
        result.stderr?.trim(),
      ]
        .filter(Boolean)
        .join('\n'),
    )
  }

  return result.stdout.trim()
}

function extractAuditJson(rawOutput) {
  const candidates = [rawOutput]

  try {
    const cliPayload = JSON.parse(rawOutput)
    if (typeof cliPayload === 'string') candidates.push(cliPayload)
    if (typeof cliPayload?.result === 'string') candidates.push(cliPayload.result)
    if (typeof cliPayload?.value === 'string') candidates.push(cliPayload.value)
  } catch {
    // CLI 的非 JSON 包装输出会在下面通过首尾花括号兜底解析。
  }

  const firstBrace = rawOutput.indexOf('{')
  const lastBrace = rawOutput.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(rawOutput.slice(firstBrace, lastBrace + 1))
  }

  for (const candidate of candidates) {
    let current = candidate
    for (let depth = 0; depth < 3; depth += 1) {
      try {
        const parsed = JSON.parse(current)
        if (parsed && Array.isArray(parsed.results)) return parsed
        if (typeof parsed === 'string') {
          current = parsed
          continue
        }
        if (typeof parsed?.result === 'string') {
          current = parsed.result
          continue
        }
      } catch {
        break
      }
    }
  }

  throw new Error(`无法解析 Playwright 巡检结果：\n${rawOutput.slice(0, 1600)}`)
}

function createMarkdown(report) {
  const counts = report.results.reduce(
    (summary, item) => {
      summary[item.status] += 1
      return summary
    },
    { pass: 0, warn: 0, fail: 0 },
  )
  const lines = [
    '# 页面路由巡检报告',
    '',
    `- 时间：${report.auditedAt}`,
    `- 地址：${report.origin}`,
    `- 结果：通过 ${counts.pass} / 警告 ${counts.warn} / 失败 ${counts.fail}`,
  ]

  if (report.homeDataError) {
    lines.push(`- 首页数据预取：${report.homeDataError}`)
  }

  lines.push('', '| 状态 | 页面 | 请求路由 | 最终路由 | HTTP | 耗时 | 问题 |', '| --- | --- | --- | --- | ---: | ---: | --- |')

  for (const item of report.results) {
    const icon = item.status === 'pass' ? '✅' : item.status === 'warn' ? '⚠️' : '❌'
    const issues = item.issues.length > 0 ? item.issues.join('；').replaceAll('|', '\\|') : '—'
    lines.push(
      `| ${icon} | ${item.label} | \`${item.path}\` | \`${item.finalPath}\` | ${item.documentStatus ?? '—'} | ${item.durationMs}ms | ${issues} |`,
    )
  }

  const problematic = report.results.filter((item) => item.status !== 'pass')
  if (problematic.length > 0) {
    lines.push('', '## 问题详情', '')
    for (const item of problematic) {
      lines.push(`### ${item.label}`, '')
      for (const issue of item.issues) lines.push(`- ${issue}`)
      for (const error of item.pageErrors) lines.push(`- 页面异常：${error}`)
      for (const error of item.consoleErrors) lines.push(`- 控制台：${error.text}`)
      for (const request of item.failedRequests.slice(0, 8)) {
        lines.push(`- 请求失败（${request.resourceType}）：${request.url} — ${request.error}`)
      }
      if (item.metrics.uiErrorLines.length > 0) {
        lines.push(`- 页面错误文案：${item.metrics.uiErrorLines.join(' / ')}`)
      }
      if (item.screenshot) lines.push(`- 截图：\`${item.screenshot}\``)
      lines.push('')
    }
  }

  return `${lines.join('\n')}\n`
}

async function main() {
  await mkdir(screenshotDir, { recursive: true })
  await readFile(browserRunner, 'utf8')

  const port = await findFreePort()
  const origin = `http://127.0.0.1:${port}`
  const serverOutput = []
  const server = spawn(
    process.execPath,
    [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: rootDir,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    },
  )

  const collectServerOutput = (chunk) => {
    serverOutput.push(String(chunk))
    if (serverOutput.length > 40) serverOutput.shift()
  }
  server.stdout.on('data', collectServerOutput)
  server.stderr.on('data', collectServerOutput)

  try {
    await waitForServer(`${origin}/api/health`)
    runCli(['open', origin, '--browser', 'chrome'])
    runCli(['resize', '1440', '900'])
    const rawResult = runCli(['--json', 'run-code', '--filename', browserRunner])
    const report = extractAuditJson(rawResult)
    const jsonPath = path.join(outputDir, 'report.json')
    const markdownPath = path.join(outputDir, 'report.md')

    await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
    await writeFile(markdownPath, createMarkdown(report), 'utf8')

    const counts = report.results.reduce(
      (summary, item) => {
        summary[item.status] += 1
        return summary
      },
      { pass: 0, warn: 0, fail: 0 },
    )

    console.log(`页面巡检完成：通过 ${counts.pass}，警告 ${counts.warn}，失败 ${counts.fail}`)
    console.log(`报告：${path.relative(rootDir, markdownPath)}`)
    console.log(`数据：${path.relative(rootDir, jsonPath)}`)

    if (counts.fail > 0) process.exitCode = 1
  } catch (error) {
    const serverLog = serverOutput.join('').trim()
    const message = error instanceof Error ? error.message : String(error)
    console.error(message)
    if (serverLog) console.error(`\nVite 输出：\n${serverLog}`)
    process.exitCode = 1
  } finally {
    try {
      runCli(['close'])
    } catch {
      // 浏览器可能未成功启动，无需覆盖主要错误。
    }
    server.kill()
  }
}

await main()
