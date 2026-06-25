import { expect, test } from '@playwright/test'

test('CRUD flow creates a user inside the isolated preview', async ({
  page,
}) => {
  await page.goto('/')
  const preview = page.frameLocator('iframe[title="PageDocument Preview"]')
  await preview.getByRole('button', { name: '新增用户' }).click()
  await preview.getByPlaceholder('请输入姓名').fill('测试用户')
  await preview.getByPlaceholder('请输入邮箱').fill('test@example.com')
  await preview.getByRole('button', { name: '保存用户' }).click()
  await expect(preview.getByText('测试用户')).toBeVisible()
})

test('AI Tool flow updates PageDocument and preview', async ({ page }) => {
  await page.goto('/')
  await page.getByPlaceholder('描述你想修改的页面…').fill('添加手机号列')
  await page.getByRole('button', { name: '发送' }).click()
  await expect(page.getByText('已通过受控 Tool 完成修改。当前未配置模型密钥，因此使用本地 MVP Agent。')).toBeVisible()
  await expect(page.getByText('当前 revision：1 · TableColumn 是独立 AST 节点')).toBeVisible()
  const preview = page.frameLocator('iframe[title="PageDocument Preview"]')
  await expect(preview.getByRole('columnheader', { name: '手机号' })).toBeVisible()
})

test('editor visual compatibility smoke test', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pooka Chat' })).toBeVisible()
  await expect(page.locator('iframe[title="PageDocument Preview"]')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Document Inspector' })).toBeVisible()
  await page.screenshot({
    fullPage: true,
    path: testInfo.outputPath('editor.png'),
  })
})
