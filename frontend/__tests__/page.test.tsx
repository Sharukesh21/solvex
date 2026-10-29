import { render } from '@testing-library/react'
import Page from '../src/app/page'

// Mock next/navigation
jest.mock('next/navigation', () => ({
  redirect: jest.fn(),
}))

describe('Page', () => {
  it('redirects to dashboard', () => {
    const { redirect } = require('next/navigation')
    render(<Page />)
    expect(redirect).toHaveBeenCalledWith('/dashboard')
  })
})
