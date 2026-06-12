'use client';

import { useState } from 'react';

export default function LGPDModal({ onConfirm, onClose }) {
  // Guardamos qual seção do accordion está aberta. Começa com a primeira (s1).
  const [secaoAberta, setSecaoAberta] = useState('s1');
  const [checked, setChecked] = useState(false);

  const toggleSecao = (id) => {
    setSecaoAberta(secaoAberta === id ? null : id);
  };

  const secoes = [
    { id: 's1', num: '01', titulo: 'Identificação do Controlador' },
    { id: 's2', num: '02', titulo: 'Dados Pessoais Coletados' },
    { id: 's3', num: '03', titulo: 'Finalidade do Tratamento' },
    { id: 's4', num: '04', titulo: 'Proteção e Segurança dos Dados' },
    { id: 's5', num: '05', titulo: 'Compartilhamento com Terceiros' },
    { id: 's6', num: '06', titulo: 'Direitos do Titular' },
    { id: 's7', num: '07', titulo: 'Retenção e Eliminação de Dados' },
    { id: 's8', num: '08', titulo: 'Cookies e Armazenamento Local' },
    { id: 's9', num: '09', titulo: 'Open Finance' },
    { id: 's10', num: '10', titulo: 'Menores de Idade' },
    { id: 's11', num: '11', titulo: 'Alterações nesta Política' },
    { id: 's12', num: '12', titulo: 'Termo de Consentimento' },
  ];

  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="modal-box" style={styles.modalBoxOverride}>
        
        {/* Barra de arrastar superior */}
        <div style={{ width: 40, height: 4, background: '#e2e8f0', borderRadius: 2, margin: '0 auto 12px', flexShrink: 0 }} />

        <div style={styles.appContainer}>
          {/* HEADER FIXO */}
          <header style={styles.header}>
            <div style={styles.headerTop}>
              <div style={styles.brand}>
                <div style={styles.brandLogo}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '18px', height: '18px' }}>
                    <path d="M12 2L12 8M12 2L8 6M12 2L16 6"/>
                    <path d="M6 12C6 9.79 6 8 12 8C18 8 18 9.79 18 12" strokeDasharray="2 0"/>
                    <path d="M6 12C6 14.21 8.69 16 12 16C15.31 16 18 14.21 18 12"/>
                    <path d="M12 16L12 22M12 22L8 18M12 22L16 18"/>
                  </svg>
                </div>
                <div>
                  <div style={styles.brandName}>Quita</div>
                  <div style={styles.brandTag}>Plataforma de Gestão de Dívidas</div>
                </div>
              </div>
              <button onClick={onClose} style={styles.closeBtn}>✕</button>
            </div>

            <div style={styles.headerHero}>
              <h1 style={styles.heroTitle}>Política de Privacidade e Proteção de Dados</h1>
              <div style={styles.headerBadges}>
                <span style={{ ...styles.badge, ...styles.badgeTeal }}>LGPD Compliant</span>
                <span style={{ ...styles.badge, ...styles.badgeWhite }}>AES-256-CBC</span>
                <span style={{ ...styles.badge, ...styles.badgeWhite }}>PostgreSQL RLS</span>
              </div>
            </div>
          </header>

          {/* DPO BAR */}
          <div style={styles.dpoBar}>
            <strong>Encarregado (DPO):</strong> Raul Antonio (UNA Divinópolis) — dpo@quita.app
          </div>

          {/* CONTEÚDO EM ACCORDION COM SCROLL INTERNO COMPACTO */}
          <main style={styles.content}>
            <p style={{ fontSize: '11px', color: '#718096', marginBottom: '10px', padding: '0 4px' }}>
              Clique nas seções abaixo para expandir e ler o conteúdo completo:
            </p>

            {secoes.map((sec) => {
              const estaAberto = secaoAberta === sec.id;
              return (
                <div key={sec.id} style={styles.accordionGroup}>
                  {/* Botão de Gatilho da Sanfona */}
                  <button 
                    onClick={() => toggleSecao(sec.id)} 
                    style={{
                      ...styles.accordionTrigger,
                      ...(estaAberto ? styles.accordionTriggerActive : {})
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={estaAberto ? styles.numActive : styles.numInactive}>{sec.num}</span>
                      <span style={{ fontWeight: '600' }}>{sec.titulo}</span>
                    </div>
                    <span style={{ fontSize: '10px', color: estaAberto ? '#0db896' : '#718096' }}>
                      {estaAberto ? '▲' : '▼'}
                    </span>
                  </button>

                  {/* Corpo com o texto original injetado */}
                  {estaAberto && (
                    <div style={styles.accordionContent}>
                      
                      {sec.id === 's1' && (
                        <>
                          <p style={styles.p}>Para os fins da Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — "LGPD"), as informações relativas ao controlador do tratamento de dados pessoais e ao Encarregado pelo Tratamento de Dados Pessoais (Data Protection Officer — "DPO") são detalhadas a seguir:</p>
                          <div style={styles.tableWrap}>
                            <table style={styles.table}>
                              <tbody>
                                <tr style={styles.tr}><td style={styles.tdScope}>Denominação</td><td style={styles.td}>Quita — Plataforma de Gestão de Dívidas Pessoais</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Natureza</td><td style={styles.td}>Projeto Acadêmico Integrador — Curso de Ciência da Computação</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Instituição</td><td style={styles.td}>Centro Universitário UNA — Campus Divinópolis, MG</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>DPO</td><td style={styles.td}>Raul Antonio — dpo@quita.app</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Vigência</td><td style={styles.td}>Junho de 2026</td></tr>
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}

                      {sec.id === 's2' && (
                        <>
                          <p style={styles.p}>A Quita coleta exclusivamente os dados necessários para a prestação do serviço, observando o princípio da <strong>necessidade</strong> previsto no Art. 6º, III da LGPD.</p>
                          <div style={styles.tableWrap}>
                            <table style={styles.table}>
                              <thead>
                                <tr style={styles.theadTr}>
                                  <th style={styles.th}>Dado Pessoal</th>
                                  <th style={styles.th}>Finalidade</th>
                                  <th style={styles.th}>Base Legal</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr style={styles.tr}><td style={styles.tdScope}>Nome completo</td><td style={styles.td}>Identificação e personalização da experiência.</td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>CPF</td><td style={styles.td}>Identificação única; prevenção de fraudes. <span style={styles.textDanger}>Criptografado em repouso (AES-256-CBC).</span></td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>E-mail</td><td style={styles.td}>Autenticação e comunicações essenciais.</td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Telefone</td><td style={styles.td}>Contato e suporte (opcional).</td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Senha</td><td style={styles.td}>Autenticação segura via hash irreversível (bcrypt com salt).</td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Renda mensal</td><td style={styles.td}>Cálculo do limite saudável de pagamento mensal (30%).</td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Dados de dívidas</td><td style={styles.td}>Credor, valor, juros e vencimento para gerar plano.</td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Histórico</td><td style={styles.td}>Acompanhamento e relatório de progresso de quitação.</td><td style={styles.td}>Consentimento</td></tr>
                                <tr style={styles.tr}><td style={styles.tdScope}>Endereço IP</td><td style={styles.td}>Segurança, rate limiting e prevenção de abusos.</td><td style={styles.td}>Legítimo interesse</td></tr>
                              </tbody>
                            </table>
                          </div>
                          <div style={{ ...styles.alert, ...styles.alertInfo }}>
                            <strong>Dado Financeiro Sensível:</strong> Renda mensal, dívidas e histórico são restritos ao próprio titular por mecanismos técnicos de isolamento de banco de dados.
                          </div>
                        </>
                      )}

                      {sec.id === 's3' && (
                        <>
                          <p style={styles.p}>Os dados pessoais coletados são tratados para as seguintes finalidades, todas diretamente relacionadas à prestação do serviço:</p>
                          <div style={styles.cardsStack}>
                            <div style={styles.card}><div style={styles.cardTitle}>Gestão de Dívidas</div><p style={styles.cardP}>Armazenamento e organização das dívidas para geração do plano.</p></div>
                            <div style={styles.card}><div style={styles.cardTitle}>Autenticação</div><p style={styles.cardP}>Verificação de identidade a cada acesso e proteção de conta.</p></div>
                            <div style={styles.card}><div style={styles.cardTitle}>Cálculo do Plano</div><p style={styles.cardP}>Recomendar o limite saudável de pagamento mensal (30% da renda).</p></div>
                            <div style={styles.card}><div style={styles.cardTitle}>Notificações</div><p style={styles.cardP}>Envio de alertas de vencimento e manutenções necessárias da conta.</p></div>
                          </div>
                          <p style={{ ...styles.p, marginTop: '8px' }}>A Quita <strong>não realiza</strong> venda de dados, marketing de terceiros ou decisões automatizadas com efeitos jurídicos sobre o titular.</p>
                        </>
                      )}

                      {sec.id === 's4' && (
                        <>
                          <p style={styles.p}>A Quita implementa medidas técnicas e organizacionais em múltiplas camadas (Art. 46 da LGPD):</p>
                          <div style={styles.layer}><div style={styles.layerNum}>1</div><div><strong>TLS 1.3:</strong> Toda comunicação usa HTTPS criptografado com HSTS ativo.</div></div>
                          <div style={styles.layer}><div style={styles.layerNum}>2</div><div><strong>AES-256-CBC:</strong> CPF é criptografado com IV aleatório antes de salvar no disco de dados.</div></div>
                          <div style={styles.layer}><div style={styles.layerNum}>3</div><div><strong>Bcrypt:</strong> Senhas salvas de forma unidirecional com salt aleatório no Supabase Auth.</div></div>
                          <div style={styles.layer}><div style={styles.layerNum}>4</div><div><strong>RLS (Row Level Security):</strong> PostgreSQL isola os registros direto no banco por UUID do JWT.</div></div>
                          <div style={styles.layer}><div style={styles.layerNum}>5</div><div><strong>IDOR & CSRF:</strong> Proteções via tokens JWT de sessão no servidor e sanitização de inputs.</div></div>
                          <div style={styles.layer}><div style={styles.layerNum}>6</div><div><strong>Rate Limiting:</strong> Bloqueios temporários por IP salvos no banco para evitar brute-force.</div></div>
                        </>
                      )}

                      {sec.id === 's5' && (
                        <>
                          <p style={styles.p}>Compartilhamos dados unicamente com fornecedores essenciais à infraestrutura (Art. 39 da LGPD):</p>
                          <ul style={styles.ul}>
                            <li><strong>Supabase, Inc. (EUA):</strong> Banco de dados relacional e auth (AWS us-east-1, SOC 2 Type II, GDPR).</li>
                            <li><strong>Vercel, Inc. (EUA):</strong> Hospedagem e funções serverless (SOC 2 Type II).</li>
                            <li><strong>Pluggy Tecnologia Ltda. (Brasil):</strong> Agregador Open Finance sob regulação do Bacen (se habilitado).</li>
                          </ul>
                          <div style={{ ...styles.alert, ...styles.alertWarn }}>
                            <strong>Transferência Internacional:</strong> Servidores Supabase/Vercel ficam nos EUA, usando cláusulas contratuais padrão.
                          </div>
                        </>
                      )}

                      {sec.id === 's6' && (
                        <>
                          <p style={styles.p}>Nos termos do Art. 18 da LGPD, você possui os seguintes direitos exercíveis de forma direta:</p>
                          <ul style={styles.ul}>
                            <li><strong>Confirmação e Acesso:</strong> Disponível direto no app em todas as telas.</li>
                            <li><strong>Correção:</strong> Edição inline de nome, telefone e renda no perfil.</li>
                            <li><strong>Eliminação:</strong> Botão "Deletar conta" remove tudo imediatamente.</li>
                            <li><strong>Portabilidade:</strong> Botão "Exportar meus dados" gera arquivo JSON completo.</li>
                            <li><strong>Revogação:</strong> A exclusão de conta revoga integralmente o consentimento.</li>
                          </ul>
                          <p style={styles.p}>Prazo de resposta do DPO para requisições complexas: até <strong>15 dias úteis</strong>.</p>
                        </>
                      )}

                      {sec.id === 's7' && (
                        <>
                          <p style={styles.p}>Retenção de acordo com bases legais:</p>
                          <ul style={styles.ul}>
                            <li><strong>Dados cadastrais/financeiros:</strong> Retidos enquanto a conta estiver ativa.</li>
                            <li><strong>Após a exclusão da conta:</strong> Eliminação imediata das tabelas produtivas (irreversível).</li>
                            <li><strong>Backups:</strong> Purgados automaticamente em um ciclo de até 7 dias.</li>
                            <li><strong>Logs de segurança (IP):</strong> Retidos por 90 dias conforme Art. 15 do Marco Civil da Internet.</li>
                          </ul>
                        </>
                      )}

                      {sec.id === 's8' && (
                        <>
                          <p style={styles.p}>Mecanismos técnicos locais livres de tracking comportamental:</p>
                          <ul style={styles.ul}>
                            <li><strong>Cookie Supabase:</strong> Token JWT para manter sessão do usuário conectada.</li>
                            <li><strong>localStorage (Tema):</strong> Salva a escolha do layout claro ou escuro.</li>
                            <li><strong>localStorage (Simulador):</strong> Guarda o valor extra de pagamento mensal configurado.</li>
                            <li><strong>localStorage (Plano):</strong> Controla o limite de 10 trocas de método a cada 30 dias.</li>
                          </ul>
                        </>
                      )}

                      {sec.id === 's9' && (
                        <>
                          <p style={styles.p}>A conexão via Open Finance (Pluggy) é <strong>estritamente opcional</strong> e exige autorização explícita. O acesso pode ser revogado a qualquer momento no app ou no banco de origem.</p>
                          <p style={styles.p}>Os dados capturados (saldos, faturas e transações) servem apenas para popular o painel e calcular amortizações, caindo sob as mesmas travas de segurança do RLS.</p>
                        </>
                      )}

                      {sec.id === 's10' && (
                        <>
                          <p style={styles.p}>A Quita <strong>não é destinada a menores de 18 anos</strong>. Ao criar a conta, declara-se maioridade penal e civil. Caso identificados cadastros de menores, a conta será sumariamente encerrada e purgada do banco de dados (Art. 14 da LGPD).</p>
                        </>
                      )}

                      {sec.id === 's11' && (
                        <>
                          <p style={styles.p}>Esta Política pode sofrer atualizações estruturais. Alterações materiais serão informadas com aviso prévio de <strong>15 dias</strong> no dashboard e por e-mail.</p>
                        </>
                      )}

                      {sec.id === 's12' && (
                        <>
                          <p style={styles.p}>Ao marcar o aceite, você manifesta concordância livre, explícita e inequívoca com o Art. 5º, XII da LGPD:</p>
                          <div style={styles.consentBox}>
                            <ul style={styles.consentList}>
                              <li>✓ Possuo 18 anos ou mais e plena capacidade civil.</li>
                              <li>✓ Consinto com a coleta de renda e dívidas para simulação do plano saudável.</li>
                              <li>✓ Entendo que a criptografia de CPF blinda minha identidade digital.</li>
                              <li>✓ Sei que posso revogar o termo excluindo minha conta a qualquer momento.</li>
                            </ul>
                            <div style={styles.consentNote}>
                              Log salvo de forma imutável no campo <code style={styles.code}>lgpd_aceito</code> na tabela de perfis de usuário para auditorias legais (Art. 8º, §5º da LGPD).
                            </div>
                          </div>
                        </>
                      )}

                    </div>
                  )}
                </div>
              );
            })}
          </main>

          {/* RODAPÉ DO COMPONENTE COM OS BOTÕES TOTALMENTE CORRIGIDOS */}
          <div style={styles.modalFooterActions}>
            <label style={styles.checkboxWrap}>
              <input 
                type="checkbox" 
                checked={checked} 
                onChange={e => setChecked(e.target.checked)} 
                style={styles.checkboxInput}
              />
              <span style={{ fontSize: '12px', color: '#1a2332', lineHeight: '1.4' }}>
                Li, compreendi e aceito integralmente os termos da LGPD e o tratamento dos meus dados descritos acima.
              </span>
            </label>

            <div style={styles.btnGroup}>
              <button 
                disabled={!checked} 
                onClick={onConfirm}
                style={{
                  ...styles.btnBase,
                  ...styles.btnPrimary,
                  ...(!checked ? styles.btnDisabled : {})
                }}
              >
                Confirmar e continuar
              </button>
              <button 
                onClick={onClose} 
                style={{ ...styles.btnBase, ...styles.btnGhost }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// ESTILOS ROBUSTOS ADAPTADOS PARA DISPOSITIVOS MÓVEIS (MOBILE-FIRST)
const styles = {
  modalBoxOverride: {
    maxHeight: '92vh',
    padding: '16px 12px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: '#ffffff'
  },
  appContainer: {
    width: '100%',
    maxWidth: '420px',
    margin: '0 auto',
    backgroundColor: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    height: '100%'
  },
  header: {
    background: '#0a1f3c',
    color: '#ffffff',
    padding: '12px',
    borderRadius: '8px 8px 0 0'
  },
  headerTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  brandLogo: {
    width: '26px',
    height: '26px',
    background: '#0db896',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontWeight: '700',
    fontSize: '14px',
  },
  brandTag: {
    fontSize: '9px',
    color: 'rgba(255,255,255,0.4)',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#fff',
    fontSize: '16px',
    cursor: 'pointer',
    padding: '4px'
  },
  headerHero: {
    paddingTop: '8px',
  },
  heroTitle: {
    fontSize: '14px',
    fontWeight: '700',
    marginBottom: '6px',
    lineHeight: '1.3'
  },
  headerBadges: {
    display: 'flex',
    gap: '4px',
  },
  badge: {
    fontSize: '9px',
    padding: '2px 6px',
    borderRadius: '4px',
    fontWeight: '600'
  },
  badgeTeal: {
    background: 'rgba(13,184,150,0.15)',
    color: '#0db896',
    border: '1px solid rgba(13,184,150,0.25)'
  },
  badgeWhite: {
    background: 'rgba(255,255,255,0.08)',
    color: 'rgba(255,255,255,0.6)',
    border: '1px solid rgba(255,255,255,0.1)'
  },
  dpoBar: {
    background: '#102848',
    color: '#ffffff',
    fontSize: '10px',
    padding: '6px 12px',
  },
  content: {
    padding: '12px 2px',
    overflowY: 'auto',
    flex: 1,
    maxHeight: '380px' // Segura o scroll vertical perfeitamente na janela do modal
  },
  accordionGroup: {
    marginBottom: '6px',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    overflow: 'hidden',
    background: '#ffffff'
  },
  accordionTrigger: {
    width: '100%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    background: '#f8fafc',
    border: 'none',
    textAlign: 'left',
    cursor: 'pointer',
    fontSize: '12px',
    color: '#1a2332',
    transition: 'background 0.15s'
  },
  accordionTriggerActive: {
    background: '#edf2f7',
    borderBottom: '1px solid #e2e8f0'
  },
  numInactive: {
    fontSize: '10px',
    fontWeight: '700',
    color: '#718096',
    background: '#e2e8f0',
    padding: '2px 5px',
    borderRadius: '4px'
  },
  numActive: {
    fontSize: '10px',
    fontWeight: '700',
    color: '#ffffff',
    background: '#0db896',
    padding: '2px 5px',
    borderRadius: '4px'
  },
  accordionContent: {
    padding: '12px',
    background: '#ffffff',
    fontSize: '12px',
    borderTop: '1px solid #e2e8f0',
    animation: 'fadeIn 0.2s ease'
  },
  p: {
    color: '#4a5568',
    fontSize: '12px',
    marginBottom: '8px',
    lineHeight: '1.5'
  },
  ul: {
    paddingLeft: '16px',
    fontSize: '12px',
    color: '#4a5568',
    marginBottom: '8px'
  },
  tableWrap: {
    overflowX: 'auto',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    marginBottom: '10px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '11px',
  },
  theadTr: {
    background: '#0a1f3c',
    color: '#ffffff',
  },
  th: {
    padding: '6px 8px',
    textAlign: 'left'
  },
  tr: {
    borderBottom: '1px solid #e2e8f0',
  },
  tdScope: {
    padding: '6px 8px',
    background: '#f1f5f9',
    fontWeight: '600',
    color: '#1a2332',
    whiteSpace: 'nowrap'
  },
  td: {
    padding: '6px 8px',
    color: '#4a5568',
  },
  textDanger: {
    color: '#c0392b',
    fontWeight: '600',
  },
  alert: {
    padding: '8px 10px',
    borderRadius: '6px',
    fontSize: '11px',
    marginBottom: '8px',
    borderLeft: '3px solid',
  },
  alertInfo: {
    background: '#ebf8f5',
    borderColor: '#0db896',
    color: '#1a4a3f',
  },
  alertWarn: {
    background: '#fffbeb',
    borderColor: '#d97706',
    color: '#78350f',
  },
  cardsStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    margin: '8px 0'
  },
  card: {
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    padding: '8px',
    background: '#f8fafc',
  },
  cardTitle: {
    fontSize: '12px',
    fontWeight: '700',
    color: '#0a1f3c',
    marginBottom: '2px'
  },
  cardP: {
    fontSize: '11px',
    color: '#4a5568',
    margin: 0,
    lineHeight: '1.4'
  },
  layer: {
    display: 'flex',
    gap: '8px',
    padding: '8px',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    marginBottom: '6px',
    background: '#f8fafc',
    alignItems: 'flex-start'
  },
  layerNum: {
    background: '#0a1f3c',
    color: '#ffffff',
    minWidth: '16px',
    height: '16px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '10px',
    flexShrink: 0
  },
  consentBox: {
    background: '#0a1f3c',
    color: '#ffffff',
    borderRadius: '6px',
    padding: '12px',
    fontSize: '11px',
    marginTop: '6px'
  },
  consentList: {
    listStyle: 'none',
    padding: 0,
  },
  consentNote: {
    marginTop: '8px',
    borderTop: '1px solid rgba(255,255,255,0.1)',
    paddingTop: '6px',
    fontSize: '10px',
    color: 'rgba(255,255,255,0.4)',
  },
  code: {
    background: 'rgba(255,255,255,0.1)',
    padding: '1px 4px',
    borderRadius: '3px',
  },
  modalFooterActions: {
    borderTop: '1px solid #e2e8f0',
    paddingTop: '12px',
    marginTop: 'auto',
    backgroundColor: '#ffffff',
    flexShrink: 0,
    width: '100%'
  },
  checkboxWrap: {
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-start',
    cursor: 'pointer',
    marginBottom: '12px',
    width: '100%'
  },
  checkboxInput: {
    marginTop: '2px',
    cursor: 'pointer'
  },
  btnGroup: {
    display: 'flex',
    gap: '8px',
    width: '100%'
  },
  btnBase: {
    flex: 1,
    padding: '10px 16px',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    border: 'none',
    textAlign: 'center',
    transition: 'opacity 0.15s',
    display: 'block'
  },
  btnPrimary: {
    background: '#0db896',
    color: '#ffffff'
  },
  btnGhost: {
    background: '#f1f5f9',
    color: '#4a5568'
  },
  btnDisabled: {
    background: '#cbd5e1',
    color: '#94a3b8',
    cursor: 'not-allowed'
  }
};
