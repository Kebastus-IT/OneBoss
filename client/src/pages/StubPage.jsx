import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import './StubPage.css'

export default function StubPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const from = params.get('from')

  // If the stub was opened directly by its address, there is no "back" inside the app
  function goBack() {
    if (location.key === 'default') navigate('/')
    else navigate(-1)
  }

  return (
    <main className="stub">
      <section className="stub__panel" aria-labelledby="stub-title">
        <p className="stub__tag">Заглушка</p>
        <h1 id="stub-title" className="stub__title">
          Этот экран ещё не готов
        </h1>

        {from ? (
          <p className="stub__text">
            Сюда ведёт: <strong>{from}</strong>
          </p>
        ) : (
          <p className="stub__text">
            Для адреса <code>{location.pathname}</code> пока нет экрана.
          </p>
        )}

        <div className="stub__actions">
          <button type="button" className="pixel-btn" onClick={goBack}>
            ← Назад
          </button>
          <Link className="pixel-btn pixel-btn--quiet" to="/">
            На начальный экран
          </Link>
        </div>
      </section>
    </main>
  )
}
