import React, { useState, useEffect, useRef } from 'react'
import { useAdopter } from '../context/AdopterContext.jsx'

export default function LoginModal() {
  const { showLoginModal, closeLogin, sendCode, verifyCode } = useAdopter()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [displayCode, setDisplayCode] = useState('')
  const timerRef = useRef(null)

  useEffect(() => {
    if (!showLoginModal) {
      setStep(1)
      setEmail('')
      setCode('')
      setError('')
      setDisplayCode('')
      setCountdown(0)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [showLoginModal])

  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            clearInterval(timerRef.current)
            return 0
          }
          return c - 1
        })
      }, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [countdown])

  if (!showLoginModal) return null

  async function handleSendCode(e) {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('请输入邮箱地址')
      return
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      setError('请输入有效的邮箱地址')
      return
    }
    try {
      setLoading(true)
      const data = await sendCode(email.trim())
      setDisplayCode(data.code || '')
      setCountdown(data.expiresIn || 60)
      setStep(2)
    } catch (e) {
      setError(e.message || '发送验证码失败')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify(e) {
    e.preventDefault()
    setError('')
    if (!code.trim() || !/^\d{6}$/.test(code.trim())) {
      setError('请输入6位数字验证码')
      return
    }
    try {
      setLoading(true)
      await verifyCode(email.trim(), code.trim())
      setCode('')
    } catch (e) {
      setError(e.message || '验证失败')
    } finally {
      setLoading(false)
    }
  }

  function handleBack() {
    setStep(1)
    setCode('')
    setError('')
  }

  return (
    <div className="modal-overlay" onClick={closeLogin}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ color: '#2d6a4f', margin: 0 }}>认养人登录</h3>
          <button className="modal-close" onClick={closeLogin}>
            ×
          </button>
        </div>

        {step === 1 ? (
          <form onSubmit={handleSendCode}>
            <div className="form-group">
              <label>邮箱地址</label>
              <input
                type="email"
                className="form-input"
                placeholder="请输入认养时填写的邮箱"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button
              type="submit"
              className="btn btn-primary btn-large"
              style={{ width: '100%', marginTop: 8 }}
              disabled={loading}
            >
              {loading ? '发送中...' : '获取验证码'}
            </button>
            <p style={{ fontSize: 12, color: '#999', marginTop: 12, textAlign: 'center' }}>
              登录后可查看您的认养订单与证书
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerify}>
            <div className="form-group">
              <label>验证码（已发送至 {email}）</label>
              <input
                type="text"
                maxLength={6}
                className="form-input"
                placeholder="请输入6位数字验证码"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                style={{ letterSpacing: 4, textAlign: 'center', fontSize: 20 }}
              />
              {displayCode && (
                <p style={{ fontSize: 12, color: '#40916c', marginTop: 8, textAlign: 'center' }}>
                  📧 演示验证码：<strong style={{ fontSize: 16 }}>{displayCode}</strong>
                  <span style={{ color: '#999', marginLeft: 8 }}>（{countdown}秒内有效）</span>
                </p>
              )}
            </div>
            {error && <p className="form-error">{error}</p>}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-large"
                style={{ flex: 1 }}
                onClick={handleBack}
                disabled={loading}
              >
                返回
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-large"
                style={{ flex: 1 }}
                disabled={loading || countdown === 0}
              >
                {loading ? '验证中...' : countdown === 0 ? '已过期' : '登录'}
              </button>
            </div>
            {countdown === 0 && (
              <p style={{ fontSize: 12, color: '#e63946', marginTop: 12, textAlign: 'center' }}>
                验证码已过期，请重新获取
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
