import { useEffect, useState } from 'react'
import { recommendationApi } from '../../api/recommendationApi'

export default function RecommendPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    void (async () => {
      setLoading(true)
      try {
        const resp = await recommendationApi.recommend(1, 10)
        setItems(resp.items || [])
      } catch (e) {
        // bỏ qua
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  return (
    <div style={{ padding: 20 }}>
      <h2>Từ vựng gợi ý</h2>
      {loading ? (
        <div>Đang tải...</div>
      ) : (
        <ul>
          {items.map((it) => (
            <li key={it.word_id}>
              Mã từ: {it.word_id} - điểm: {it.score.toFixed(3)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
