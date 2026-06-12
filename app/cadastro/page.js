'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient';
import { validarCPF, validarEmail, validarSenha, forca, parseCurrency, sanitizar } from '../../lib/validations';
import { maskCPF, maskPhone, maskDate, maskCurrency, filterName } from '../../lib/masks';
import { compararPlanos, formatarPrazo, SALARIO_MINIMO_2026 } from '../../lib/calculadora';
import LGPDModal from '../../components/LGPDModal';

const FRASES = [
  'Menos dívidas. Mais Quita.',
  'O plano perfeito para a quitação começa agora.',
  'Um passo de cada vez — você vai conseguir!',
  'Você só precisa vencer 1 dia de cada vez!',
];

// ORDEM: 1.Dívidas → 2.Dados (com renda) → 3.Plano
const ETAPAS = ['dividas', 'pessoal', 'plano'];
const ETAPA_LABEL = { dividas: 'Dívidas', pessoal: 'Dados', plano: 'Plano' };

function StepIndicator({ etapa }) {
  return (
    <div className="step-indicator">
      {ETAPAS.map((e, i) => {
        const idx = ETAPAS.indexOf(etapa);
        const status = i < idx ? 'done' : i === idx ? 'active' : 'pending';
        return (
          <span key={e} style={{ display: 'flex', alignItems: 'center', flex: i < ETAPAS.length - 1 ? 1 : 'none' }}>
            <span className={`step-dot ${status}`} title={ETAPA_LABEL[e]}>
              {status === 'done' ? '✓' : i + 1}
            </span>
            {i < ETAPAS.length - 1 && <span className={`step-line ${status === 'done' ? 'done' : ''}`} />}
          </span>
        );
      })}
    </div>
  );
}

// Modal de alerta de pagamento excessivo
function ModalPagamentoAlto({ valor, recomendado, onConfirmar, onAjustar }) {
  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onAjustar()}>
      <div className="modal-box">
        <div style={{ width: 40, height: 4, background: 'var(--border)', borderRadius: 2, margin: '0 auto 20px' }} />
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>
            Valor acima do recomendado
          </h3>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', lineHeight: 1.6 }}>
            Queres pagar <strong>R$ {valor}</strong> por mês, mas recomendamos no máximo{' '}
            <strong style={{ color: 'var(--teal)' }}>R$ {recommended}</strong> (30% da tua renda).
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 10, lineHeight: 1.5 }}>
            Comprometer mais do que 30% da renda com dívidas pode dificultar o pagamento de despesas essenciais como alimentação, renda e transporte.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onConfirmar} style={{ marginBottom: 10 }}>
          Entendi, quero continuar assim
        </button>
        <button className="btn btn-outline" onClick={onAjustar}>
          Ajustar para o valor recomendado
        </button>
      </div>
    </div>
  );
}

export default function Cadastro() {
  const router = useRouter();
  const [etapa, setEtapa] = useState('boas-vindas');
  const [nomeInicial, setNomeInicial] = useState('');
  const [debts, setDebts] = useState([]);
  const [planoEscolhido, setPlanoEscolhido] = useState('avalanche');
  const [formPessoal, setFormPessoal] = useState({ nome: '', cpf: '', email: '', telefone: '', senha: '' });
  const [lgpdAceito, setLgpdAceito] = useState(false);
  const [showLGPD, setShowLGPD] = useState(false);
  const [tmpDebt, setTmpDebt] = useState({ credor: '', valor: '', juros: '', vencimento: '' });
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [fraseIdx, setFraseIdx] = useState(0);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  
  // Controlo do pagamento mensal e do modo de escolha
  const [pagamentoMensal, setPagamentoMensal] = useState('');
  const [modoPagamento, setModoPagamento] = useState('recomendado'); // recomendado | personalizado
  
  const [showAlertaPagamento, setShowAlertaPagamento] = useState(false);

  // Renda mensal
  const [tipoRenda, setTipoRenda] = useState('');
  const [rendaPersonalizada, setRendaPersonalizada] = useState('');

  const rendaMensal = useMemo(() => {
    if (tipoRenda === 'minimo') return SALARIO_MINIMO_2026;
    if (tipoRenda === 'personalizada') return parseCurrency(rendaPersonalizada);
    return 0;
  }, [tipoRenda, rendaPersonalizada]);

  // 30% da renda = limite máximo recomendado
  const limiteRecomendado = useMemo(() => rendaMensal * 0.3, [rendaMensal]);

  // Transforma o valor inserido para o formato numérico da calculadora
  const valorMensalNum = parseCurrency(pagamentoMensal);

  // Passa o valor do pagamento mensal diretamente para a simulação dos planos
  const comparativo = useMemo(() => {
    if (debts.length === 0 || valorMensalNum <= 0) return null;
    return compararPlanos(debts, valorMensalNum);
  }, [debts, valorMensalNum]);

  // Boas-vindas
  function goToDebts() {
    if (!nomeInicial.trim()) return;
    setFormPessoal(p => ({ ...p, nome: nomeInicial }));
    setEtapa('dividas');
  }

  // Dívidas
  function addDebt() {
    if (!tmpDebt.credor.trim() || !tmpDebt.valor) return;
    const valor = parseCurrency(tmpDebt.valor);
    if (valor <= 0) return;
    setDebts(prev => [...prev, {
      id: Date.now(),
      credor: sanitizar(tmpDebt.credor),
      valor,
      valorStr: tmpDebt.valor,
      juros: tmpDebt.juros,
      vencimento: tmpDebt.vencimento,
    }]);
    setTmpDebt({ credor: '', valor: '', juros: '', vencimento: '' });
  }
  function removeDebt(id) { setDebts(prev => prev.filter(d => d.id !== id)); }
  function handleDebtKeyDown(e) { if (e.key === 'Enter') addDebt(); }

  // Validações dos dados pessoais
  const senhaScore = forca(formPessoal.senha);
  const rendaValida = rendaMensal > 0;
  const pessoalValido =
    formPessoal.nome.trim() &&
    validarCPF(formPessoal.cpf) &&
    validarEmail(formPessoal.email) &&
    formPessoal.telefone.trim() &&
    validarSenha(formPessoal.senha) &&
    rendaValida &&
    lgpdAceito;

  // Inicializa o input com o valor Recomendado (30% da renda) por padrão ao avançar
  function irParaPlano() {
    if (limiteRecomendado > 0) {
      setPagamentoMensal(limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
      setModoPagamento('recomendado');
    } else {
      setPagamentoMensal('');
      setModoPagamento('personalizado');
    }
    setEtapa('plano');
  }

  // Só mostra o modal de aviso se o valor ultrapassar estritamente os 30% recomendados
  function tentarFinalizar() {
    if (limiteRecomendado > 0 && valorMensalNum > (limiteRecomendado + 0.005)) {
      setShowAlertaPagamento(true);
      return;
    }
    finalizarCadastro();
  }

  async function finalizarCadastro() {
    setShowAlertaPagamento(false);
    if (!pessoalValido || valorMensalNum <= 0) return;
    setLoading(true);
    setErro('');

    try {
      const res = await fetch('/api/auth/cadastro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: formPessoal.nome,
          cpf: formPessoal.cpf,
          email: formPessoal.email,
          senha: formPessoal.senha,
          telefone: formPessoal.telefone,
          plano_quitacao: planoEscolhido,
          dividas: debts,
          renda_mensal: rendaMensal,
          pagamento_mensal: valorMensalNum
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErro(json.error || 'Erro ao criar conta.');
        setLoading(false);
        return;
      }

      const { error: loginErr } = await supabase.auth.signInWithPassword({
        email: formPessoal.email,
        password: formPessoal.senha,
      });

      if (loginErr) {
        setErro('Conta criada! Faz login para continuar.');
        setLoading(false);
        router.push('/login');
        return;
      }

      setEtapa('loading');
      startLoadingAnimation();
    } catch {
      setErro('Erro de ligação. Tenta novamente.');
      setLoading(false);
    }
  }

  function startLoadingAnimation() {
    let progress = 0;
    let fi = 0;
    const phraseInterval = setInterval(() => {
      fi = (fi + 1) % FRASES.length;
      setFraseIdx(fi);
    }, 2500);
    const progressInterval = setInterval(() => {
      progress++;
      setLoadingProgress(progress);
      if (progress >= 100) {
        clearInterval(progressInterval);
        clearInterval(phraseInterval);
        setTimeout(() => router.replace('/dashboard'), 600);
      }
    }, 55);
  }

  // ---- RENDERS ----

  if (etapa === 'loading') {
    return (
      <div className="app-container" style={{ 
        justifyContent: 'center', 
        alignItems: 'center', 
        padding: '32px 24px', 
        textAlign: 'center', 
        background: '#f8fafc',
        minHeight: '100vh'
      }}>
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          .custom-spinner { animation: spin 1s linear infinite; }
        `}} />

        <div style={{
          background: '#ffffff',
          borderRadius: '16px',
          padding: '40px 24px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03), 0 1px 3px rgba(0, 0, 0, 0.02)',
          border: '1px solid #e2e8f0',
          width: '100%',
          maxWidth: '380px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          <div style={{ position: 'relative', width: '72px', height: '72px', marginBottom: '24px' }}>
            <svg className="custom-spinner" width="72" height="72" viewBox="0 0 50 50" style={{ transformOrigin: 'center' }}>
              <circle cx="25" cy="25" r="20" fill="none" stroke="#edf2f7" strokeWidth="4" />
              <circle cx="25" cy="25" r="20" fill="none" stroke="#0db896" strokeWidth="4" strokeDasharray="31.4 31.4" strokeLinecap="round" />
            </svg>
            <div style={{ 
              position: 'absolute', 
              top: 0, left: 0, right: 0, bottom: 0, 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '13px', fontWeight: '700', color: '#0a1f3c'
            }}>
              {loadingProgress}%
            </div>
          </div>

          <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#0a1f3c', marginBottom: '8px', letterSpacing: '-0.3px' }}>
            Analisando dados financeiros
          </h2>
          
          <p key={fraseIdx} style={{ fontSize: '13px', color: '#4a5568', lineHeight: '1.5', minHeight: '40px', margin: '0 0 28px 0', padding: '0 8px' }}>
            "{FRASES[fraseIdx]}"
          </p>

          <div style={{ width: '100%', height: '6px', background: '#edf2f7', borderRadius: '100px', overflow: 'hidden', marginBottom: '6px' }}>
            <div style={{ width: `${loadingProgress}%`, height: '100%', background: '#0db896', borderRadius: '100px', transition: 'width 0.05s ease-out' }} />
          </div>
          
          {/* TEXTO CORRIGIDO — Sem termos de BD à vista */}
          <span style={{ fontSize: '11px', color: '#a0aec0', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🔐 Ambiente seguro e dados criptografados
          </span>
        </div>
      </div>
    );
  }

  if (etapa === 'boas-vindas') {
    return (
      <div className="app-container" style={{ minHeight: '100vh' }}>
        <div style={{ background: 'var(--navy-grad)', padding: '60px 28px 48px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '220px', height: '220px', background: 'radial-gradient(circle, rgba(16,217,168,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <img src="/logo.png" alt="Quita" style={{ width: 64, height: 64, borderRadius: 18 }} />
            <div style={{ fontSize: 36 }}>👋</div>
          </div>
          <h1 style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 28, color: '#FFF', fontWeight: 800 }}>
            Olá! Eu sou o Quita.
          </h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 10, lineHeight: 1.6 }}>
            Vou ajudar-te a criar um plano personalizado para liquidares as tuas dívidas mais rapidamente.
          </p>
        </div>
        <div style={{ padding: '36px 28px', flex: 1 }}>
          <div className="input-group">
            <label>Como posso chamar-te?</label>
            <div className="input-wrap">
              <input
                value={nomeInicial}
                onChange={e => setNomeInicial(filterName(e.target.value))}
                placeholder="O teu primeiro nome"
                autoFocus
                onKeyDown={e => e.key === 'Enter' && goToDebts()}
              />
            </div>
          </div>
          <button className="btn btn-primary" disabled={!nomeInicial.trim()} onClick={goToDebts} style={{ marginTop: 8 }}>
            Começar →
          </button>
          <button className="btn btn-ghost" onClick={() => router.push('/login')} style={{ marginTop: 12 }}>
            Já tenho conta
          </button>
        </div>
      </div>
    );
  }

  // ETAPA 1: DÍVIDAS
  if (etapa === 'dividas') {
    return (
      <div className="app-container" style={{ padding: '28px 24px', minHeight: '100vh' }}>
        <StepIndicator etapa="dividas" />
        <div style={{ marginBottom: 24 }}>
          <h2 className="display-title" style={{ fontSize: 22 }}>As tuas dívidas, {nomeInicial}!</h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6, lineHeight: 1.5 }}>
            Regista o que deves. Quanto mais completo for, melhor será o plano.
          </p>
        </div>

        {debts.map((d, i) => (
          <div key={d.id} className="debt-item anim-fade-up">
            <span className="debt-num">#{i + 1}</span>
            <div className="debt-info">
              <div className="debt-name">{d.credor}</div>
              <div className="debt-val">
                R$ {d.valorStr}
                {d.juros ? ` · ${d.juros}% a.m.` : ''}
                {d.vencimento ? ` · ${d.vencimento}` : ''}
              </div>
            </div>
            <button className="debt-remove" onClick={() => removeDebt(d.id)}>✕</button>
          </div>
        ))}

        <div style={{ background: 'var(--bg-card)', borderRadius: 20, padding: '18px 16px', marginBottom: 16, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          <div className="input-group" style={{ marginBottom: 10 }}>
            <label>Credor</label>
            <div className="input-wrap">
              <input value={tmpDebt.credor} onChange={e => setTmpDebt(p => ({ ...p, credor: e.target.value }))} placeholder="Ex.: Cartão Nubank" onKeyDown={handleDebtKeyDown} />
            </div>
          </div>
          <div className="input-group" style={{ marginBottom: 10 }}>
            <label>Valor total da dívida</label>
            <div className="input-wrap">
              <span className="prefix">R$</span>
              <input className="has-prefix" value={tmpDebt.valor} onChange={e => setTmpDebt(p => ({ ...p, valor: maskCurrency(e.target.value) }))} placeholder="0,00" onKeyDown={handleDebtKeyDown} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Juros % a.m.</label>
              <div className="input-wrap">
                <input value={tmpDebt.juros} onChange={e => setTmpDebt(p => ({ ...p, juros: e.target.value.replace(/[^0-9.,]/g,'') }))} placeholder="Ex.: 3,5" onKeyDown={handleDebtKeyDown} />
              </div>
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Vencimento</label>
              <div className="input-wrap">
                <input value={tmpDebt.vencimento} onChange={e => setTmpDebt(p => ({ ...p, vencimento: maskDate(e.target.value) }))} placeholder="DD/MM/AAAA" onKeyDown={handleDebtKeyDown} />
              </div>
            </div>
          </div>
          <button className="btn btn-secondary" disabled={!tmpDebt.credor.trim() || !tmpDebt.valor} onClick={addDebt} style={{ marginTop: 14 }}>
            + Adicionar dívida
          </button>
        </div>

        <button className="btn btn-primary" disabled={debts.length === 0} onClick={() => setEtapa('pessoal')}>
          {debts.length === 0 ? 'Adiciona pelo menos uma dívida' : `Continuar com ${debts.length} dívida${debts.length !== 1 ? 's' : ''} →`}
        </button>
        <button className="btn btn-ghost" onClick={() => setEtapa('boas-vindas')} style={{ marginTop: 8 }}>← Voltar</button>
      </div>
    );
  }

  // ETAPA 2: DADOS PESSOAIS + RENDA
  if (etapa === 'pessoal') {
    return (
      <div className="app-container" style={{ padding: '28px 24px', minHeight: '100vh' }}>
        {showLGPD && (
          <LGPDModal
            onConfirm={() => { setLgpdAceito(true); setShowLGPD(false); }}
            onClose={() => setShowLGPD(false)}
          />
        )}

        <StepIndicator etapa="pessoal" />

        <div style={{ marginBottom: 24 }}>
          <h2 className="display-title" style={{ fontSize: 22 }}>Os teus dados</h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6 }}>Para criar a tua conta em segurança.</p>
        </div>

        {erro && <div className="alert alert-error visible"><span>⚠️</span><span>{erro}</span></div>}

        {/* RENDA MENSAL */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '1px', textTransform: 'uppercase' }}>
            Renda mensal
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-sub)', marginBottom: 12, lineHeight: 1.5 }}>
            Vou usar este valor para recomendar quanto deves reservar por mês para as dívidas.
          </p>
          <div className="income-options">
            <div className={`income-opt${tipoRenda === 'minimo' ? ' selected' : ''}`} onClick={() => setTipoRenda('minimo')}>
              <span className="opt-icon">💵</span>
              <span className="opt-label">Salário mínimo</span>
              <span className="opt-sub">R$ {SALARIO_MINIMO_2026.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className={`income-opt${tipoRenda === 'personalizada' ? ' selected' : ''}`} onClick={() => setTipoRenda('personalizada')}>
              <span className="opt-icon">✏️</span>
              <span className="opt-label">Personalizada</span>
              <span className="opt-sub">Insere o valor</span>
            </div>
          </div>
          {tipoRenda === 'minimo' && (
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>Valor de referência atualizado (2026).</p>
          )}
          {tipoRenda === 'personalizada' && (
            <div className="input-group" style={{ marginTop: 12 }}>
              <label>Quanto ganhas por mês?</label>
              <div className="input-wrap">
                <span className="prefix">R$</span>
                <input className="has-prefix" value={rendaPersonalizada} onChange={e => setRendaPersonalizada(maskCurrency(e.target.value))} placeholder="0,00" inputMode="numeric" />
              </div>
            </div>
          )}
        </div>

        <div className="input-group">
          <label>Nome completo</label>
          <div className="input-wrap">
            <input value={formPessoal.nome} onChange={e => setFormPessoal(p => ({ ...p, nome: filterName(e.target.value) }))} placeholder="O teu nome completo" />
          </div>
        </div>

        <div className="input-group">
          <label>CPF</label>
          <div className="input-wrap">
            <input value={formPessoal.cpf} onChange={e => setFormPessoal(p => ({ ...p, cpf: maskCPF(e.target.value) }))} placeholder="000.000.000-00"
              className={formPessoal.cpf && formPessoal.cpf.replace(/\D/g,'').length === 11 && !validarCPF(formPessoal.cpf) ? 'error' : ''} />
          </div>
          {formPessoal.cpf && formPessoal.cpf.replace(/\D/g,'').length === 11 && !validarCPF(formPessoal.cpf) && (
            <div className="input-error-msg visible">CPF inválido</div>
          )}
        </div>

        <div className="input-group">
          <label>E-mail</label>
          <div className="input-wrap">
            <input type="email" value={formPessoal.email} onChange={e => setFormPessoal(p => ({ ...p, email: e.target.value }))} placeholder="seu@email.com"
              className={formPessoal.email && !validarEmail(formPessoal.email) ? 'error' : ''} />
          </div>
          {formPessoal.email && !validarEmail(formPessoal.email) && (
            <div className="input-error-msg visible">E-mail inválido (ex: usuario@dominio.com)</div>
          )}
        </div>

        <div className="input-group">
          <label>Telefone</label>
          <div className="input-wrap">
            <input value={formPessoal.telefone} onChange={e => setFormPessoal(p => ({ ...p, telefone: maskPhone(e.target.value) }))} placeholder="(11) 99999-9999" />
          </div>
        </div>

        <div className="input-group">
          <label>Senha</label>
          <div className="input-wrap">
            <input type={mostrarSenha ? 'text' : 'password'} value={formPessoal.senha}
              onChange={e => setFormPessoal(p => ({ ...p, senha: e.target.value }))}
              placeholder="Mín. 8 chars, maiúscula, número, especial" />
            <span className="suffix-icon" onClick={() => setMostrarSenha(v => !v)}>
              {mostrarSenha ? '🙈' : '👁️'}
            </span>
          </div>
          <div className={`pwd-strength ${senhaScore === 1 ? 'fraca' : senhaScore === 2 ? 'media' : senhaScore === 3 ? 'forte' : ''}`}>
            <span /><span /><span />
          </div>
          {formPessoal.senha && (
            <div className="pwd-strength-label" style={{ color: senhaScore === 1 ? 'var(--red)' : senhaScore === 2 ? 'var(--orange)' : 'var(--teal)' }}>
              {senhaScore === 1 ? 'Fraca' : senhaScore === 2 ? 'Média' : senhaScore === 3 ? 'Forte ✓' : ''}
            </div>
          )}
          {formPessoal.senha && !validarSenha(formPessoal.senha) && (
            <div className="input-error-msg visible">Usa uma maiúscula, um número e um caráter especial (!@#$%)</div>
          )}
        </div>

        <div className="security-badge">
          <span>🔐</span>
          <span>CPF encriptado. Dados protegidos nos termos da LGPD.</span>
        </div>

        <label className="checkbox-wrap">
          <input type="checkbox" checked={lgpdAceito}
            onChange={e => { if (e.target.checked) setShowLGPD(true); else setLgpdAceito(false); }} />
          <span>
            Li e aceito a{' '}
            <button onClick={() => setShowLGPD(true)}
              style={{ background: 'none', border: 'none', color: 'var(--teal)', fontWeight: 700, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>
              Política de Privacidade
            </button>
          </span>
        </label>

        <button className="btn btn-primary" disabled={!pessoalValido} onClick={irParaPlano} style={{ marginTop: 4 }}>
          Ver o meu plano →
        </button>
        <button className="btn btn-ghost" onClick={() => setEtapa('dividas')} style={{ marginTop: 8 }}>← Voltar</button>
      </div>
    );
  }

  // ETAPA 3: PLANO
  if (etapa === 'plano') {
    const av = comparativo?.avalanche;
    const bn = comparativo?.boladeneve;
    const rec = comparativo?.recomendado || 'avalanche';
    
    // Alerta fica vermelho se passar estritamente do teto recomendado
    const isEstourado = limiteRecomendado > 0 && valorMensalNum > (limiteRecomendado + 0.005);

    return (
      <div className="app-container" style={{ padding: '28px 24px', minHeight: '100vh' }}>
        {showAlertaPagamento && (
          <ModalPagamentoAlto
            valor={valorMensalNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            recomendado={limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            onConfirmar={finalizarCadastro}
            onAjustar={() => {
              setPagamentoMensal(limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
              setModoPagamento('recomendado');
              setShowAlertaPagamento(false);
            }}
          />
        )}

        <StepIndicator etapa="plano" />

        <div style={{ marginBottom: 20 }}>
          <h2 className="display-title" style={{ fontSize: 22 }}>Escolhe o teu método</h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6, lineHeight: 1.5 }}>
            Calculei dois planos com base nas tuas dívidas. Escolhe o que melhor se adapta a ti.
          </p>
        </div>

        {/* SELETOR DE VALOR MENSAL */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>
            Quanto vais pagar por mês?
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
            <button 
              type="button"
              className={`btn ${modoPagamento === 'recomendado' ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ 
                padding: '10px', 
                fontSize: '13px', 
                border: modoPagamento === 'recomendado' ? '2px solid var(--teal)' : '1px solid var(--border)',
                background: modoPagamento === 'recomendado' ? 'rgba(13,184,150,0.08)' : 'transparent',
                color: modoPagamento === 'recomendado' ? 'var(--teal)' : 'var(--text-sub)',
                fontWeight: '700'
              }}
              onClick={() => {
                setModoPagamento('recomendado');
                setPagamentoMensal(limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
              }}
            >
              💵 Recomendado (30%)
            </button>
            <button 
              type="button"
              className={`btn ${modoPagamento === 'personalizado' ? 'btn-secondary' : 'btn-ghost'}`}
              style={{ 
                padding: '10px', 
                fontSize: '13px', 
                border: modoPagamento === 'personalizado' ? '2px solid var(--teal)' : '1px solid var(--border)',
                background: modoPagamento === 'personalizado' ? 'rgba(13,184,150,0.08)' : 'transparent',
                color: modoPagamento === 'personalizado' ? 'var(--teal)' : 'var(--text-sub)',
                fontWeight: '700'
              }}
              onClick={() => {
                setModoPagamento('personalizado');
                setPagamentoMensal('');
              }}
            >
              ✏️ Outro Valor
            </button>
          </div>

          <div className="input-wrap" style={{ borderColor: isEstourado ? 'var(--red)' : 'var(--border)' }}>
            <span className="prefix" style={{ color: isEstourado ? 'var(--red)' : 'var(--text-muted)' }}>R$</span>
            <input 
              className="has-prefix" 
              value={pagamentoMensal}
              disabled={modoPagamento === 'recomendado'}
              onChange={e => setPagamentoMensal(maskCurrency(e.target.value))}
              placeholder="0,00" 
              style={{ color: isEstourado ? 'var(--red)' : 'var(--text)' }}
            />
          </div>
        </div>

        {/* FEEDBACK DE SEGURANÇA ORÇAMENTAL */}
        {limiteRecomendado > 0 && (
          <div style={{
            fontSize: 12, 
            color: isEstourado ? 'var(--red)' : 'var(--teal)',
            marginBottom: 20, 
            fontWeight: 600,
            background: isEstourado ? 'rgba(192,57,43,0.08)' : 'var(--teal-bg)',
            padding: '8px 12px', 
            borderRadius: 10,
            border: `1px solid ${isEstourado ? 'rgba(192,57,43,0.25)' : 'rgba(16,217,168,0.2)'}`,
          }}>
            {isEstourado
              ? `⚠️ Acima do recomendado (Máx. seguro: R$ ${limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} extraídos dos 30% da tua renda)`
              : `✅ Orçamento Seguro: Até R$ ${limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} por mês mantém as tuas contas saudáveis.`}
          </div>
        )}

        {/* Card Avalanche */}
        <div className={`plan-compare-card${planoEscolhido === 'avalanche' ? ' selected' : ''}${rec === 'avalanche' ? ' recommended' : ''}`}
          onClick={() => setPlanoEscolhido('avalanche')} style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ fontSize: 28 }}>⚡</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>Avalanche</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>Liquida primeiro a dívida com os juros mais altos</div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              <div style={{ width: 22, height: 22, borderRadius: '50%',
                border: `2px solid ${planoEscolhido === 'avalanche' ? 'var(--teal)' : 'var(--border)'}`,
                background: planoEscolhido === 'avalanche' ? 'var(--teal)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#0C2340' }}>
                {planoEscolhido === 'avalanche' ? '✓' : ''}
              </div>
            </div>
          </div>
          {av && valorMensalNum > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ background: 'var(--bg-alt)', borderRadius: 10, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, marginBottom: 2 }}>PRAZO</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>{formatarPrazo(av.mesesTotal)}</div>
              </div>
              <div style={{ background: 'var(--bg-alt)', borderRadius: 10, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, marginBottom: 2 }}>JUROS TOTAIS</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--red)' }}>
                  R$ {av.jurosTotal.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </div>
              </div>
              {av.economiaVsSemPlano > 0 && (
                <div style={{ background: 'var(--teal-bg)', borderRadius: 10, padding: '10px 12px', gridColumn: '1/-1' }}>
                  <div style={{ fontSize: 12, color: 'var(--teal)', fontWeight: 700 }}>
                    💰 Economiza R$ {av.economiaVsSemPlano.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} vs. Bola de neve
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', padding: '4px 0' }}>Insere um valor mensal válido para simular os prazos</div>
          )}
        </div>

        {/* Card Bola de neve */}
        <div className={`plan-compare-card${planoEscolhido === 'boladeneve' ? ' selected' : ''}${rec === 'boladeneve' ? ' recommended' : ''}`}
          onClick={() => setPlanoEscolhido('boladeneve')} style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ fontSize: 28 }}>⛄</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>Bola de neve</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>Liquida primeiro a menor dívida (foco na motivação)</div>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              <div style={{ width: 22, height: 22, borderRadius: '50%',
                border: `2px solid ${planoEscolhido === 'boladeneve' ? 'var(--teal)' : 'var(--border)'}`,
                background: planoEscolhido === 'boladeneve' ? 'var(--teal)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#0C2340' }}>
                {planoEscolhido === 'boladeneve' ? '✓' : ''}
              </div>
            </div>
          </div>
          {bn && valorMensalNum > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ background: 'var(--bg-alt)', borderRadius: 10, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, marginBottom: 2 }}>PRAZO</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>{formatarPrazo(bn.mesesTotal)}</div>
              </div>
              <div style={{ background: 'var(--bg-alt)', borderRadius: 10, padding: '10px 12px' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, marginBottom: 2 }}>JUROS TOTAIS</div>
                <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--red)' }}>
                  R$ {bn.jurosTotal.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </div>
              </div>
              {bn.economiaVsSemPlano > 0 && (
                <div style={{ background: 'var(--teal-bg)', borderRadius: 10, padding: '10px 12px', gridColumn: '1/-1' }}>
                  <div style={{ fontSize: 12, color: 'var(--teal)', fontWeight: 700 }}>
                    💰 Economiza R$ {bn.economiaVsSemPlano.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} vs. Avalanche
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', padding: '4px 0' }}>Insere um valor mensal válido para simular os prazos</div>
          )}
        </div>

        <button className="btn btn-primary" disabled={loading || valorMensalNum <= 0} onClick={tentarFinalizar}>
          {loading ? <><span className="spinner" />A criar conta...</> : `Criar conta com ${planoEscolhido === 'avalanche' ? '⚡ Avalanche' : '⛄ Bola de neve'} →`}
        </button>
        <button className="btn btn-ghost" onClick={() => setEtapa('pessoal')} style={{ marginTop: 8 }}>← Voltar</button>
      </div>
    );
  }
}
