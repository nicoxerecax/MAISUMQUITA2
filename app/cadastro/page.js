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

// NOVA ORDEM: 1.Dívidas → 2.Dados(com renda) → 3.Plano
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
            Você quer pagar <strong>R$ {valor}</strong> a mais por mês, mas recomendamos no máximo{' '}
            <strong style={{ color: 'var(--teal)' }}>R$ {recommended}</strong> (30% da sua renda).
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 10, lineHeight: 1.5 }}>
            Comprometer mais que 30% da renda com dívidas pode dificultar pagar despesas essenciais como alimentação, aluguel e transporte.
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
  const [pagamentoExtra, setPagamentoExtra] = useState('');
  const [showAlertaPagamento, setShowAlertaPagamento] = useState(false);

  // Renda mensal
  const [tipoRenda, setTipoRenda] = useState('');
  const [rendaPersonalizada, setRendaPersonalizada] = useState('');

  const rendaMensal = useMemo(() => {
    if (tipoRenda === 'minimo') return SALARIO_MINIMO_2026;
    if (tipoRenda === 'personalizada') return parseCurrency(rendaPersonalizada);
    return 0;
  }, [tipoRenda, rendaPersonalizada]);

  // 30% da renda = limite recomendado
  const limiteRecomendado = rendaMensal * 0.3;

  // Calcular comparativo de planos (usando renda para sugerir extra)
  const extraNum = parseCurrency(pagamentoExtra);
  const comparativo = useMemo(() => {
    if (debts.length === 0) return null;
    return compararPlanos(debts, extraNum);
  }, [debts, extraNum]);

  // boas-vindas
  function goToDebts() {
    if (!nomeInicial.trim()) return;
    setFormPessoal(p => ({ ...p, nome: nomeInicial }));
    setEtapa('dividas');
  }

  // dívidas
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

  // pessoal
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

  // Ao ir para plano, pré-preencher pagamento extra com 30% da renda se não preenchido
  function irParaPlano() {
    if (!pagamentoExtra && limiteRecomendado > 0) {
      setPagamentoExtra(limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
    }
    setEtapa('plano');
  }

  // Verificar alerta antes de finalizar
  function tentarFinalizar() {
    if (limiteRecomendado > 0 && extraNum > limiteRecomendado) {
      setShowAlertaPagamento(true);
      return;
    }
    finalizarCadastro();
  }

  async function finalizarCadastro() {
    setShowAlertaPagamento(false);
    if (!pessoalValido) return;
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
        setErro('Conta criada! Faça login para continuar.');
        setLoading(false);
        router.push('/login');
        return;
      }

      setEtapa('loading');
      startLoadingAnimation();
    } catch {
      setErro('Erro de conexão. Tente novamente.');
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

  // PARTE REESTRUTURADA E CORRIGIDA PARA O PADRÃO CLEAN EXIGIDO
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
        {/* Adiciona a animação nativa do spinner diretamente no escopo do componente */}
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .custom-spinner {
            animation: spin 1s linear infinite;
          }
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
          {/* Loader Circular SVG usando a paleta do app */}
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

          <h2 style={{ 
            fontSize: '18px', 
            fontWeight: '700', 
            color: '#0a1f3c', 
            marginBottom: '8px',
            letterSpacing: '-0.3px'
          }}>
            Analisando dados financeiros
          </h2>
          
          <p key={fraseIdx} style={{ 
            fontSize: '13px', 
            color: '#4a5568', 
            lineHeight: '1.5',
            minHeight: '40px',
            margin: '0 0 28px 0',
            padding: '0 8px'
          }}>
            "{FRASES[fraseIdx]}"
          </p>

          {/* Barra de progresso horizontal slim e polida */}
          <div style={{ 
            width: '100%', 
            height: '6px', 
            background: '#edf2f7', 
            borderRadius: '100px', 
            overflow: 'hidden',
            marginBottom: '6px'
          }}>
            <div style={{ 
              width: `${loadingProgress}%`, 
              height: '100%', 
              background: '#0db896',
              borderRadius: '100px',
              transition: 'width 0.05s ease-out'
            }} />
          </div>
          
          <span style={{ fontSize: '11px', color: '#a0aec0', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Configurando PostgreSQL RLS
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
            Vou te ajudar a criar um plano personalizado para quitar suas dívidas mais rápido.
          </p>
        </div>
        <div style={{ padding: '36px 28px', flex: 1 }}>
          <div className="input-group">
            <label>Como posso te chamar?</label>
            <div className="input-wrap">
              <input
                value={nomeInicial}
                onChange={e => setNomeInicial(filterName(e.target.value))}
                placeholder="Seu primeiro nome"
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
          <h2 className="display-title" style={{ fontSize: 22 }}>Suas dívidas, {nomeInicial}!</h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6, lineHeight: 1.5 }}>
            Cadastre o que você deve. Quanto mais completo, melhor o plano.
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
          {debts.length === 0 ? 'Adicione ao menos uma dívida' : `Continuar com ${debts.length} dívida${debts.length !== 1 ? 's' : ''} →`}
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
          <h2 className="display-title" style={{ fontSize: 22 }}>Seus dados</h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6 }}>Para criar sua conta com segurança.</p>
        </div>

        {erro && <div className="alert alert-error visible"><span>⚠️</span><span>{erro}</span></div>}

        {/* RENDA MENSAL */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '1px', textTransform: 'uppercase' }}>
            Renda mensal
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-sub)', marginBottom: 12, lineHeight: 1.5 }}>
            Vou usar pra recomendar o quanto reservar por mês pras suas dívidas.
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
              <span className="opt-sub">Digite o valor</span>
            </div>
          </div>
          {tipoRenda === 'minimo' && (
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>Valor de referência atualizado (2026).</p>
          )}
          {tipoRenda === 'personalizada' && (
            <div className="input-group" style={{ marginTop: 12 }}>
              <label>Quanto você ganha por mês?</label>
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
            <input value={formPessoal.nome} onChange={e => setFormPessoal(p => ({ ...p, nome: filterName(e.target.value) }))} placeholder="Seu nome completo" />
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
            <div className="input-error-msg visible">Use maiúscula, número e caractere especial (!@#$%)</div>
          )}
        </div>

        <div className="security-badge">
          <span>🔐</span>
          <span>CPF criptografado. Dados protegidos conforme a LGPD.</span>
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
          Ver meu plano →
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

    return (
      <div className="app-container" style={{ padding: '28px 24px', minHeight: '100vh' }}>
        {showAlertaPagamento && (
          <ModalPagamentoAlto
            valor={extraNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            recomendado={limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            onConfirmar={finalizarCadastro}
            onAjustar={() => {
              setPagamentoExtra(limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
              setShowAlertaPagamento(false);
            }}
          />
        )}

        <StepIndicator etapa="plano" />

        <div style={{ MaggieBottom: 20 }}>
          <h2 className="display-title" style={{ fontSize: 22 }}>Escolha seu método</h2>
          <p style={{ fontSize: 14, color: 'var(--text-sub)', marginTop: 6, lineHeight: 1.5 }}>
            Calculei dois planos com suas dívidas. Escolha o que mais combina com você.
          </p>
        </div>

        {/* Pagamento extra — pré-preenchido com 30% da renda */}
        <div className="input-group" style={{ marginBottom: 8 }}>
          <label>Quanto pode pagar a mais por mês? (opcional)</label>
          <div className="input-wrap">
            <span className="prefix">R$</span>
            <input className="has-prefix" value={pagamentoExtra}
              onChange={e => setPagamentoExtra(maskCurrency(e.target.value))}
              placeholder="Ex.: 300,00" />
          </div>
        </div>

        {/* Indicador do limite recomendado */}
        {limiteRecomendado > 0 && (
          <div style={{
            fontSize: 12, color: extraNum > limiteRecomendado ? 'var(--orange)' : 'var(--teal)',
            marginBottom: 16, fontWeight: 600,
            background: extraNum > limiteRecomendado ? 'rgba(245,166,35,0.08)' : 'var(--teal-bg)',
            padding: '8px 12px', borderRadius: 10,
            border: `1px solid ${extraNum > limiteRecomendado ? 'rgba(245,166,35,0.25)' : 'rgba(16,217,168,0.2)'}`,
          }}>
            {extraNum > limiteRecomendado
              ? `⚠️ Acima do recomendado (máx. R$ ${limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} = 30% da renda)`
              : `✅ Recomendado: até R$ ${limiteRecomendado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} por mês (30% da renda)`}
          </div>
        )}

        {/* Card Avalanche */}
        <div className={`plan-compare-card${planoEscolhido === 'avalanche' ? ' selected' : ''}${rec === 'avalanche' ? ' recommended' : ''}`}
          onClick={() => setPlanoEscolhido('avalanche')} style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ fontSize: 28 }}>⚡</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>Avalanche</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>Paga a dívida com maior juros primeiro</div>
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
          {av && (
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
          )}
        </div>

        {/* Card Bola de neve */}
        <div className={`plan-compare-card${planoEscolhido === 'boladeneve' ? ' selected' : ''}${rec === 'boladeneve' ? ' recommended' : ''}`}
          onClick={() => setPlanoEscolhido('boladeneve')} style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, MaggieBottom: 12 }}>
            <div style={{ fontSize: 28 }}>⛄</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>Bola de neve</div>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>Quita a menor dívida primeiro (motivação)</div>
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
          {bn && (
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
          )}
        </div>

        <button className="btn btn-primary" disabled={loading} onClick={tentarFinalizar}>
          {loading ? <><span className="spinner" />Criando conta...</> : `Criar conta com ${planoEscolhido === 'avalanche' ? '⚡ Avalanche' : '⛄ Bola de neve'} →`}
        </button>
        <button className="btn btn-ghost" onClick={() => setEtapa('pessoal')} style={{ marginTop: 8 }}>← Voltar</button>
      </div>
    );
  }
}
