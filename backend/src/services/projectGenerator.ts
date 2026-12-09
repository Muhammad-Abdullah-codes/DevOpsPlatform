import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { AppError } from '../utils/AppError'

export const SUPPORTED_TEMPLATES = ['node-template', 'python-template'] as const
export type TemplateKey = (typeof SUPPORTED_TEMPLATES)[number]

export interface GenerateProjectInput {
  name: string
  description: string
  teamName: string
  template: string
  environment: string
}

export interface GeneratedProject {
  name: string
  template: TemplateKey
  outputDir: string
  files: string[]
  cleanup: () => Promise<void>
}

const PROJECT_NAME_REGEX = /^[a-z][a-z0-9-]{1,61}[a-z0-9]$/
const UNREPLACED_PLACEHOLDER_REGEX = /(?<!\$)\{\{[A-Z0-9_]+\}\}/
const SKIPPED_ENTRIES = new Set([
  'node_modules',
  '.venv',
  'venv',
  '__pycache__',
  '.pytest_cache',
  'dist',
  '.git',
])

export function validateProjectName(name: string): boolean {
  if (!PROJECT_NAME_REGEX.test(name)) {
    return false
  }
  if (name.includes('--')) {
    return false
  }
  return true
}

export function resolveTemplatesRoot(): string {
  return path.resolve(__dirname, '..', '..', '..', 'templates')
}

async function copyFiltered(srcDir: string, destDir: string): Promise<void> {
  await fs.mkdir(destDir, { recursive: true })
  const entries = await fs.readdir(srcDir, { withFileTypes: true })

  for (const entry of entries) {
    if (SKIPPED_ENTRIES.has(entry.name)) {
      continue
    }
    const srcPath = path.join(srcDir, entry.name)
    const destPath = path.join(destDir, entry.name)

    if (entry.isDirectory()) {
      await copyFiltered(srcPath, destPath)
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath)
    }
  }
}

async function listRelativeFiles(
  rootDir: string,
  currentDir = rootDir,
): Promise<string[]> {
  const entries = await fs.readdir(currentDir, { withFileTypes: true })
  const results: string[] = []

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name)
    if (entry.isDirectory()) {
      const nested = await listRelativeFiles(rootDir, fullPath)
      results.push(...nested)
    } else if (entry.isFile()) {
      results.push(path.relative(rootDir, fullPath).replace(/\\/g, '/'))
    }
  }

  return results
}

export async function cleanupGeneratedProject(outputDir: string): Promise<void> {
  await fs.rm(outputDir, { recursive: true, force: true })
}

export async function generateProject(
  input: GenerateProjectInput,
): Promise<GeneratedProject> {
  if (!validateProjectName(input.name)) {
    throw new AppError(
      400,
      'Invalid project name: use 3-63 lowercase letters, digits, or single hyphens',
    )
  }

  if (!SUPPORTED_TEMPLATES.includes(input.template as TemplateKey)) {
    throw new AppError(400, `Unsupported template: ${input.template}`)
  }

  const templateKey = input.template as TemplateKey
  const templateDir = path.join(resolveTemplatesRoot(), templateKey)

  const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), 'devops-project-'))

  try {
    await copyFiltered(templateDir, outputDir)

    const replacements: Record<string, string> = {
      '{{PROJECT_NAME}}': input.name,
      '{{PROJECT_DESCRIPTION}}': input.description,
      '{{TEAM_NAME}}': input.teamName,
      '{{ENVIRONMENT}}': input.environment,
    }

    const files = await listRelativeFiles(outputDir)

    for (const relFile of files) {
      const fullPath = path.join(outputDir, relFile)
      let content = await fs.readFile(fullPath, 'utf8')

      for (const [token, value] of Object.entries(replacements)) {
        content = content.split(token).join(value)
      }

      if (UNREPLACED_PLACEHOLDER_REGEX.test(content)) {
        throw new AppError(
          500,
          `Unreplaced template placeholder found in ${relFile}`,
        )
      }

      await fs.writeFile(fullPath, content, 'utf8')
    }

    return {
      name: input.name,
      template: templateKey,
      outputDir,
      files,
      cleanup: () => cleanupGeneratedProject(outputDir),
    }
  } catch (err) {
    await cleanupGeneratedProject(outputDir)
    throw err
  }
}
