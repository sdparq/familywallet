import { useState } from 'react'
import { guessCategory } from '../lib/parse'
import { parseSms } from '../lib/sms'
import { useData } from '../lib/store'
import { Card } from './ui'

const PASOS = [
  'En el iPhone abre Atajos → Automatización → + → Mensaje.',
  'En «Remitente» elige el contacto o número del banco y marca «Ejecutar inmediatamente».',
  'Añade la acción «Obtener contenido de la URL» y pega el enlace de abajo. Método: POST.',
  'En «Cuerpo de la solicitud» elige JSON, añade un campo de texto llamado text y ponle dentro «Entrada del atajo».',
]

/** Clave larga y aleatoria para el enlace: nadie la adivina y no es la contraseña. */
const newToken = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')

export default function SmsSetup() {
  const { data, dispatch } = useData()
  const [sms, setSms] = useState('')
  const [copied, setCopied] = useState(false)

  const token = data.settings.smsToken
  const url = token ? `${window.location.origin}/api/sms?token=${token}` : null
  const result = sms.trim() ? parseSms(sms) : null
  const category = result?.kind === 'gasto'
    ? guessCategory(result.expense.concept,
        data.transactions.map((tx) => ({ concept: tx.concept, category: tx.category }))) ?? 'Otros'
    : null

  const setToken = (value: string | undefined) =>
    dispatch({ type: 'settings.set', patch: { smsToken: value } })

  const copy = async () => {
    if (!url) return
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card title="Gastos automáticos por SMS">
      <p className="text-sm text-neutral-600">
        El iPhone reenvía aquí el SMS que manda el banco con cada compra y el gasto se
        apunta solo. Se configura una vez en cada móvil, en la app Atajos.
      </p>

      {!url ? (
        <button type="button" className="btn-primary mt-3 w-full" onClick={() => setToken(newToken())}>
          Crear el enlace para el atajo
        </button>
      ) : (
        <>
          <div className="mt-3">
            <span className="label">Enlace para pegar en el atajo</span>
            <code className="block break-all rounded-md border border-line bg-neutral-50 px-3 py-2 text-xs">
              {url}
            </code>
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn-primary flex-1" onClick={() => void copy()}>
                {copied ? 'Copiado' : 'Copiar enlace'}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => confirm('El enlace actual dejará de funcionar en los móviles donde esté puesto. ¿Crear uno nuevo?') &&
                  setToken(newToken())}
              >
                Cambiar
              </button>
            </div>
            <p className="mt-2 text-xs text-neutral-500">
              Este enlace solo sirve para apuntar gastos: no deja ver ni tocar nada más.
              Si se pierde un móvil, cámbialo y el anterior queda anulado.
            </p>
          </div>

          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-neutral-600">
            {PASOS.map((paso) => <li key={paso}>{paso}</li>)}
          </ol>
        </>
      )}

      <div className="mt-4 border-t border-line pt-3">
        <label className="label" htmlFor="sms">Probar un SMS de tu banco</label>
        <textarea
          id="sms"
          rows={3}
          className="field text-xs"
          placeholder="Pega aquí un SMS real del banco para ver qué haría"
          value={sms}
          onChange={(event) => setSms(event.target.value)}
        />
        {result && (
          <p className={`mt-2 text-sm ${result.kind === 'gasto' ? 'text-emerald-700' : 'text-neutral-500'}`}>
            {result.kind === 'gasto'
              ? `Apuntaría: ${result.expense.concept} · ${result.expense.amount} ${result.expense.currency} · ${category} · ${result.expense.date}`
              : `No lo apuntaría. ${result.reason}`}
          </p>
        )}
        <p className="mt-2 text-xs text-neutral-500">Esta prueba no guarda nada.</p>
      </div>
    </Card>
  )
}
