import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAdopter } from '../context/AdopterContext.jsx'
import { adopterApi, certificateApi } from '../api/index.js'

function formatDate(date) {
  if (!date) return '-'
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatDateTime(date) {
  if (!date) return '-'
  const d = new Date(date)
  if (isNaN(d.getTime())) return '-'
  return formatDate(date) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
}

export default function MyAdoptionsPage() {
  const { adopter, loading: authLoading, openLogin, logout } = useAdopter()
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (authLoading) return
    if (!adopter) {
      openLogin()
      return
    }
    loadOrders()
  }, [authLoading, adopter])

  async function loadOrders() {
    if (!adopter) return
    try {
      setLoading(true)
      setError('')
      const res = await adopterApi.getOrders(adopter.token)
      if (res.code === 200) {
        setOrders(res.data || [])
      } else if (res.code === 401) {
        logout()
        openLogin()
      } else {
        setError(res.message || '加载失败')
      }
    } catch (e) {
      if (e.code === 401) {
        logout()
        openLogin()
      } else {
        setError(e.message || '加载失败，请稍后重试')
      }
    } finally {
      setLoading(false)
    }
  }

  function handleDownload(certNo) {
    if (!certNo) return
    const link = document.createElement('a')
    link.href = certificateApi.download(certNo)
    link.download = `certificate-${certNo}.pdf`
    link.click()
  }

  if (authLoading || !adopter) {
    return (
      <div className="page-loading">
        <p>加载中...</p>
      </div>
    )
  }

  return (
    <div className="my-adoptions-page">
      <div className="page-header">
        <div>
          <h1 style={{ margin: 0, color: '#2d6a4f' }}>🐾 我的认养专区</h1>
          <p style={{ margin: '8px 0 0', color: '#666' }}>
            认养人：<strong style={{ color: '#1b4332' }}>{adopter.name || '匿名认养人'}</strong>
            <span style={{ marginLeft: 12, fontSize: 13 }}>（{adopter.email}）</span>
          </p>
        </div>
        <button className="btn btn-secondary" onClick={logout}>
          退出登录
        </button>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button className="btn-text" onClick={loadOrders} style={{ color: '#fff', textDecoration: 'underline' }}>
            重新加载
          </button>
        </div>
      )}

      {loading ? (
        <div className="page-loading">
          <p>加载认养订单中...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: 64, marginBottom: 16 }}>🌿</div>
          <h3 style={{ margin: 0, color: '#2d6a4f' }}>还没有认养记录</h3>
          <p style={{ margin: '12px 0 24px', color: '#666' }}>快去认养一只可爱的川金丝猴吧～</p>
          <Link to="/" className="btn btn-primary btn-large">
            去认养
          </Link>
        </div>
      ) : (
        <div>
          <div className="stats-bar">
            <span style={{ color: '#52b788' }}>
              🎉 您已成功认养 <strong>{orders.length}</strong> 只川金丝猴
            </span>
          </div>

          <div className="order-list">
            {orders.map((order) => (
              <div key={order.id} className="order-card">
                <div className="order-card-head">
                  <div className="order-monkey">
                    {order.monkeyImageUrl && (
                      <img src={order.monkeyImageUrl} alt={order.monkeyName} className="order-monkey-img" />
                    )}
                    <div>
                      <h3 style={{ margin: 0, color: '#1b4332' }}>🐒 {order.monkeyName || '未知'}</h3>
                      <p className="order-no">订单号：{order.orderNo}</p>
                    </div>
                  </div>
                  <span className="badge badge-success">已完成</span>
                </div>

                <div className="order-info-grid">
                  <div className="info-item">
                    <span className="info-label">认养档位</span>
                    <span className="info-value">{order.tierName || '-'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">认养金额</span>
                    <span className="info-value" style={{ color: '#e76f51', fontWeight: 600 }}>
                      ¥{order.totalAmount ? Number(order.totalAmount).toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">认养日期</span>
                    <span className="info-value">{formatDate(order.adoptionDate)}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">支付时间</span>
                    <span className="info-value">{formatDateTime(order.paidAt)}</span>
                  </div>
                  {order.certificateNo && (
                    <div className="info-item" style={{ gridColumn: '1 / -1' }}>
                      <span className="info-label">证书编号</span>
                      <span className="info-value" style={{ fontFamily: 'monospace', color: '#2d6a4f' }}>
                        {order.certificateNo}
                      </span>
                    </div>
                  )}
                </div>

                <div className="order-actions">
                  {order.certificateNo ? (
                    <>
                      <Link to={`/certificate/${order.certificateNo}`} className="btn btn-primary">
                        📜 查看证书
                      </Link>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleDownload(order.certificateNo)}
                      >
                        ⬇️ 下载 PDF
                      </button>
                    </>
                  ) : (
                    <span style={{ color: '#999', fontSize: 13 }}>证书生成中...</span>
                  )}
                  {order.monkeyId && (
                    <Link to={`/monkey/${order.monkeyId}`} className="btn btn-outline">
                      查看猴子详情
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
