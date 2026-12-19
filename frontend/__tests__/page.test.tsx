import Page from '../src/app/page'
import { redirect } from 'next/navigation'

// Mock next/navigation
jest.mock('next/navigation', () => ({
  redirect: jest.fn(),
}))

describe('Page', () => {
  it('redirects to dashboard', () => {
    try {
      Page()
    } catch {
      // next redirect throws in real environment
    }
    expect(redirect).toHaveBeenCalledWith('/dashboard')
  })
})
