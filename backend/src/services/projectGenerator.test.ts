import fs from 'node:fs/promises'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { generateProject, validateProjectName } from './projectGenerator'

describe('projectGenerator', () => {
  it('validates project names strictly', () => {
    expect(validateProjectName('customer-management')).toBe(true)
    expect(validateProjectName('inventory-management')).toBe(true)
    expect(validateProjectName('app123')).toBe(true)

    expect(validateProjectName('ab')).toBe(false)
    expect(validateProjectName('UpperCase')).toBe(false)
    expect(validateProjectName('bad_name')).toBe(false)
    expect(validateProjectName('-leading')).toBe(false)
    expect(validateProjectName('trailing-')).toBe(false)
    expect(validateProjectName('two--hyphens')).toBe(false)
    expect(validateProjectName('../escape')).toBe(false)
  })

  it('rejects invalid project names and unknown templates', async () => {
    await expect(
      generateProject({
        name: 'INVALID_NAME',
        description: 'Test',
        teamName: 'Alpha Development Team',
        template: 'node-template',
        environment: 'staging',
      }),
    ).rejects.toThrow(/Invalid project name/)

    await expect(
      generateProject({
        name: 'valid-app',
        description: 'Test',
        teamName: 'Alpha Development Team',
        template: 'unknown-template',
        environment: 'staging',
      }),
    ).rejects.toThrow(/Unsupported template/)
  })

  it('generates from node-template, replaces all placeholders, and cleans up temp dir', async () => {
    const project = await generateProject({
      name: 'customer-management',
      description: 'Customer service API',
      teamName: 'Alpha Development Team',
      template: 'node-template',
      environment: 'staging',
    })

    try {
      expect(project.files).toContain('package.json')
      expect(project.files).toContain('src/app.js')
      expect(project.files.some((f) => f.startsWith('node_modules/'))).toBe(false)

      for (const rel of project.files) {
        const content = await fs.readFile(path.join(project.outputDir, rel), 'utf8')
        expect(content).not.toMatch(/(?<!\$)\{\{[A-Z0-9_]+\}\}/)
      }

      const pkg = JSON.parse(
        await fs.readFile(path.join(project.outputDir, 'package.json'), 'utf8'),
      )
      expect(pkg.name).toBe('customer-management')
      expect(pkg.description).toBe('Customer service API')
    } finally {
      await project.cleanup()
    }

    await expect(fs.access(project.outputDir)).rejects.toThrow()
  })

  it('generates from python-template, replaces all placeholders, and cleans up temp dir', async () => {
    const project = await generateProject({
      name: 'inventory-management',
      description: 'Inventory service API',
      teamName: 'Beta Development Team',
      template: 'python-template',
      environment: 'staging',
    })

    try {
      expect(project.files).toContain('app/main.py')
      expect(project.files).toContain('requirements.txt')
      expect(project.files.some((f) => f.startsWith('.venv/'))).toBe(false)

      for (const rel of project.files) {
        const content = await fs.readFile(path.join(project.outputDir, rel), 'utf8')
        expect(content).not.toMatch(/(?<!\$)\{\{[A-Z0-9_]+\}\}/)
      }

      const mainPy = await fs.readFile(
        path.join(project.outputDir, 'app/main.py'),
        'utf8',
      )
      expect(mainPy).toContain('inventory-management')
      expect(mainPy).toContain('Beta Development Team')
    } finally {
      await project.cleanup()
    }

    await expect(fs.access(project.outputDir)).rejects.toThrow()
  })
})
