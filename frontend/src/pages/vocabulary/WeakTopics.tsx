import { useEffect, useState } from 'react'
import { analyticsApi } from '../../api/analyticsApi'

export default function WeakTopics() {
  const [mastery, setMastery] = useState<any>(null)

  useEffect(() => {
    void (async () => {
      try {
        const m = await analyticsApi.getMastery()
        setMastery(m)
      } catch (e) {
        // bỏ qua
      }
    })()
  }, [])

  if (!mastery) return <div style={{ padding: 20 }}>Đang tải...</div>

  // Tạm coi các band có mức mastery thấp là chủ đề yếu
  const weak = (mastery.bands || []).filter((b: any) => b.mastery < 0.5)

  return (
    <div style={{ padding: 20 }}>
      <h2>Chủ đề yếu (suy ra từ mastery)</h2>
      {weak.length === 0 ? (
        <div>Chưa phát hiện band yếu nào.</div>
      ) : (
        <ul>
          {weak.map((b: any) => (
            <li key={b.band}>{b.band} - mastery: {(b.mastery * 100).toFixed(0)}%</li>
          ))}
        </ul>
      )}
    </div>
  )
}
