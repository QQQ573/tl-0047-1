import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { adopterApi } from '../api/index.js'

const STORAGE_KEY = 'adopter_token'
const STORAGE_EMAIL = 'adopter_email'
const STORAGE_NAME = 'adopter_name'

const AdopterContext = createContext(null)

export function AdopterProvider({ children }) {
  const [adopter, setAdopter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showLoginModal, setShowLoginModal] = useState(false)

  useEffect(() => {
    const token = sessionStorage.getItem(STORAGE_KEY)
    const email = sessionStorage.getItem(STORAGE_EMAIL)
    const name = sessionStorage.getItem(STORAGE_NAME)
    if (token && email) {
      setAdopter({ token, email, name: name || '' })
    }
    setLoading(false)
  }, [])

  const sendCode = useCallback(async (email) => {
    const res = await adopterApi.sendCode({ email })
    if (res.code === 200) {
      return res.data
    }
    throw new Error(res.message || '发送验证码失败')
  }, [])

  const verifyCode = useCallback(async (email, code) => {
    const res = await adopterApi.verify({ email, code })
    if (res.code === 200) {
      const { adopterToken, email: e, name } = res.data
      sessionStorage.setItem(STORAGE_KEY, adopterToken)
      sessionStorage.setItem(STORAGE_EMAIL, e)
      if (name) sessionStorage.setItem(STORAGE_NAME, name)
      setAdopter({ token: adopterToken, email: e, name: name || '' })
      setShowLoginModal(false)
      return true
    }
    throw new Error(res.message || '验证失败')
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_EMAIL)
    sessionStorage.removeItem(STORAGE_NAME)
    setAdopter(null)
  }, [])

  const openLogin = useCallback(() => setShowLoginModal(true), [])
  const closeLogin = useCallback(() => setShowLoginModal(false), [])

  return (
    <AdopterContext.Provider
      value={{
        adopter,
        loading,
        sendCode,
        verifyCode,
        logout,
        showLoginModal,
        openLogin,
        closeLogin
      }}
    >
      {children}
    </AdopterContext.Provider>
  )
}

export function useAdopter() {
  const context = useContext(AdopterContext)
  if (!context) {
    throw new Error('useAdopter must be used within an AdopterProvider')
  }
  return context
}

export default AdopterContext
