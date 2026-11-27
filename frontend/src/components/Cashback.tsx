import { useEffect, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { NEGOCIO_INICIAL } from '../config/interfaz';
import { enlaceTransaccion, traducir } from '../solana/tx';
import {
  crearTokenCashback,
  guardarConfig,
  leerConfig,
  saldoCashback,
  type ConfigCashback,
} from '../solana/lealtad';
import { RESERVA_INICIAL } from '../solana/cashback';

const formato = (valor: number) =>
  valor.toLocaleString('es-MX', { maximumFractionDigits: 2 });
const enlaceCuenta = (direccion: string) =>
  `https://explorer.solana.com/address/${direccion}?cluster=devnet`;

export function Cashback() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const dueno = wallet.publicKey?.toBase58() ?? '';
  const [config, setConfig] = useState<ConfigCashback | null>(null);
  const [negocio, setNegocio] = useState(NEGOCIO_INICIAL);
  const [simbolo, setSimbolo] = useState('CBK');
  const [mintExistente, setMintExistente] = useState('');
  const [reserva, setReserva] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [fase, setFase] = useState('');
  const [firma, setFirma] = useState('');
  const [error, setError] = useState('');
  const [consulta, setConsulta] = useState('');
  const [saldoConsulta, setSaldoConsulta] = useState<number | null>(null);

  useEffect(() => {
    setConfig(dueno ? leerConfig(dueno) : null);
    setFirma('');
    setError('');
  }, [dueno]);

  useEffect(() => {
    setReserva(null);
    if (config && dueno) {
      saldoCashback(connection, config.mint, dueno)
        .then(setReserva)
        .catch((causa) => setError(traducir(causa)));
    }
  }, [config, dueno, connection, firma]);

  function actualizar(nueva: ConfigCashback | null) {
    if (nueva) guardarConfig(dueno, nueva);
    else {
      try {
        localStorage.removeItem('cashback:' + dueno);
      } catch {
        // Sin almacenamiento disponible no cambia el token on-chain.
      }
    }
    setConfig(nueva);
  }

  async function crear(evento: React.FormEvent) {
    evento.preventDefault();
    setOcupado(true);
    setError('');
    setFirma('');
    setFase('Preparando token…');
    try {
      const resultado = await crearTokenCashback(
        wallet,
        connection,
        negocio,
        simbolo,
        {
          onEstado: (estado) =>
            setFase(
              estado === 'firma'
                ? 'Revisa la solicitud en tu wallet…'
                : 'Esperando confirmación de la red…',
            ),
        },
      );
      actualizar({
        mint: resultado.mint,
        porcentaje: config?.porcentaje ?? 5,
      });
      setFirma(resultado.firma);
    } catch (causa) {
      setError(traducir(causa));
    } finally {
      setOcupado(false);
      setFase('');
    }
  }

  async function consultar(evento: React.FormEvent) {
    evento.preventDefault();
    setSaldoConsulta(null);
    setError('');
    if (!config) return;
    try {
      setSaldoConsulta(
        await saldoCashback(connection, config.mint, consulta),
      );
    } catch (causa) {
      setError(traducir(causa));
    }
  }

  return <>
    <div className="section-heading">
      <div>
        <p className="eyebrow">TOKEN-2022 · SPL</p>
        <h2>Cashback del negocio</h2>
      </div>
      <span className="tag">Token de recompensa</span>
    </div>
    {!wallet.publicKey ? (
      <section className="panel">
        <p className="help">
          Conecta la wallet que es autoridad de tu registro para configurar el cashback.
        </p>
      </section>
    ) : (
      <div className="two-columns">
        <section className="panel">
          <div className="panel-heading">
            <h3>Token de cashback</h3>
            <span className="small-note">Con firma</span>
          </div>
          {!config ? <>
            <form onSubmit={crear}>
              <fieldset disabled={ocupado}>
                <label>
                  Nombre del negocio
                  <input value={negocio} onChange={(e) => setNegocio(e.target.value)} required />
                </label>
                <label>
                  Símbolo
                  <input
                    value={simbolo}
                    maxLength={10}
                    onChange={(e) => setSimbolo(e.target.value)}
                    required
                  />
                </label>
                <p className="help">
                  Crea un token Token-2022 con metadata, 2 decimales y una reserva de{' '}
                  {formato(RESERVA_INICIAL)} tokens. Tu wallet será la autoridad del mint
                  y su delegado permanente.
                </p>
                <button className="button primary" type="submit">
                  {ocupado ? 'Creando…' : 'Crear token y reserva'}
                </button>
              </fieldset>
            </form>
            <details className="technical-details">
              <summary>Usar un token que ya creaste</summary>
              <label>
                Dirección del mint
                <input
                  value={mintExistente}
                  onChange={(e) => setMintExistente(e.target.value)}
                  spellCheck={false}
                />
              </label>
              <button
                className="button secondary"
                type="button"
                disabled={!mintExistente.trim()}
                onClick={() =>
                  actualizar({ mint: mintExistente.trim(), porcentaje: 5 })
                }
              >
                Usar este token
              </button>
            </details>
          </> : <>
            <p className="label">Mint</p>
            <a href={enlaceCuenta(config.mint)} target="_blank" rel="noreferrer">
              <code className="address">{config.mint}</code>
            </a>
            <p className="balance">
              {reserva === null ? '—' : formato(reserva)}{' '}
              <span>tokens en reserva</span>
            </p>
            <label>
              Porcentaje de cashback por compra
              <input
                type="number"
                min="0.5"
                max="100"
                step="0.5"
                value={config.porcentaje}
                onChange={(e) => {
                  const porcentaje = Number(e.target.value);
                  if (porcentaje > 0 && porcentaje <= 100) {
                    actualizar({ ...config, porcentaje });
                  }
                }}
              />
            </label>
            <p className="help">
              Una compra de 100 regresa {formato(config.porcentaje)} tokens al cliente.
            </p>
            <button className="text-button" type="button" onClick={() => actualizar(null)}>
              Configurar otro token
            </button>
          </>}
          {ocupado && <p className="notice information" role="status">{fase}</p>}
          {firma && (
            <p className="notice success" role="status">
              <strong>Token creado.</strong>
              <br />
              <a href={enlaceTransaccion(firma)} target="_blank" rel="noreferrer">
                Ver transacción en Explorer
              </a>
            </p>
          )}
          {error && <p className="notice error" role="alert">{error}</p>}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h3>Saldo de un cliente</h3>
            <span className="small-note">Sin firma</span>
          </div>
          <form onSubmit={consultar}>
            <fieldset disabled={!config}>
              <label>
                Wallet del cliente
                <input
                  value={consulta}
                  onChange={(e) => {
                    setConsulta(e.target.value);
                    setSaldoConsulta(null);
                  }}
                  spellCheck={false}
                  autoComplete="off"
                  required
                />
              </label>
              <button className="button" type="submit">Consultar cashback</button>
            </fieldset>
          </form>
          {saldoConsulta !== null && (
            <p className="public-balance">
              {formato(saldoConsulta)} <span>tokens</span>
            </p>
          )}
        </section>
      </div>
    )}
    <aside className="explanation">
      <strong>Venta y cashback en una sola transacción.</strong>
      <p>
        Al registrar una venta con wallet de recompensa, la transacción incluye la
        instrucción del programa, la creación de la ATA del cliente y la transferencia
        desde la reserva. Si una falla, no se aplica ninguna.
      </p>
    </aside>
  </>;
}
