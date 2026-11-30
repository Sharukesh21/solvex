import Page from '../src/app/page'

// Mock next/navigation
jest.mock('next/navigation', () => ({
  redirect: jest.fn(),
}))

describe('Page', () => {
  it('redirects to dashboard', () => {
    const { redirect } = require('next/navigation')
    try {
      Page()
    } catch {
      // next redirect throws in real environment
    }
    expect(redirect).toHaveBeenCalledWith('/dashboard')
  })
})
