'use client';

import { useState } from 'react';

export default function LGPDModal({ onConfirm, onClose }) {
  const [secaoAtiva, setSecaoAtiva] = useState('s1');
  const [checked, setChecked] = useState(false);

  const secoes = [
    { id: 's1', num: '01', titulo: 'Identificação' },
    { id: 's2', num: '02', titulo: 'Dados Coletados' },
    { id: 's3', num: '03', titulo: 'Finalidade' },
    { id: 's4', num: '04', titulo: 'Proteção e Segurança' },
    { id: 's5', num: '05', titulo: 'Compartilhamento' },
    { id: 's6', num: '06', titulo: 'Direitos do Titular' },
    { id: 's7', num: '07', titulo: 'Retenção e Eliminação' },
    { id: 's8', num: '08', titulo: 'Cookies e Armazenamento' },
    { id: 's9', num: '09', titulo: 'Open Finance' },
    { id: 's10', num: '10', titulo: 'Menores de Idade' },
    { id: 's11', num: '11', titulo: 'Alterações' },
    { id: 's12', num: '12', titulo: 'Termo de Consentimento' },
  ];

  return (
    <div className="modal-overlay open" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="modal-box" style={styles.modalBoxOverride}>
        
        {/* Barra de arrastar do modal */}
        <div style={{ width: 40, height: 4, background: 'var(--border)', borderRadius: 2, margin: '0 auto 12px', flexShrink: 0 }} />

        <div style={styles.appContainer}>
          {/* HEADER */}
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
                <span style={{ ...styles.badge, ...styles.badgeWhite }}>Supabase RLS</span>
              </div>
            </div>
          </header>

          {/* DPO BAR */}
          <div style={styles.dpoBar}>
            <strong>Encarregado (DPO):</strong> Raul Antonio (UNA Divinópolis) — <a href="mailto:dpo@quita.app" style={{color: '#0db896', textDecoration: 'none'}}>dpo@quita.app</a>
          </div>

          {/* TABS DE NAVEGAÇÃO */}
          <div style={styles.navContainer}>
            <div style={styles.navScroll}>
              {secoes.map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => setSecaoAtiva(sec.id)}
                  style={{
                    ...styles.navButton,
                    ...(secaoAtiva === sec.id ? styles.navButtonActive : {}),
                  }}
                >
                  <span style={styles.navButtonNum}>{sec.num}</span> {sec.titulo}
                </button>
              ))}
            </div>
          </div>

          {/* CONTEÚDO BRUTO DO HTML */}
          <main style={styles.content}>
            
            {secaoAtiva === 's1' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>01</span>
                  <h2 style={styles.sectionTitle}>Identificação do Controlador e do Encarregado</h2>
                </div>
                <p style={styles.p}>Para os fins da Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — "LGPD"), as informações relativas ao controlador do tratamento de dados pessoais e ao Encarregado pelo Tratamento de Dados Pessoais (Data Protection Officer — "DPO") são detalhadas a seguir:</p>
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <tbody>
                      <tr style={styles.tr}><td style={styles.tdScope}>Denominação do Controlador</td><td style={styles.td}>Quita — Plataforma de Gestão de Dívidas Pessoais</td></tr>
                      <tr style={styles.tr}><td style={styles.tdScope}>Natureza do Projeto</td><td style={styles.td}>Projeto Acadêmico Integrador (Componente Curricular)</td></tr>
                      <tr style={styles.tr}><td style={styles.tdScope}>Instituição de Ensino vinculada</td><td style={styles.td}>Centro Universitário UNA — Campus Divinópolis, MG</td></tr>
                      <tr style={styles.tr}><td style={styles.tdScope}>Curso Vinculado</td><td style={styles.td}>Bacharelado em Ciência da Computação (Primeiro Período)</td></tr>
                      <tr style={styles.tr}><td style={styles.tdScope}>Identidade do Encarregado (DPO)</td><td style={styles.td}>Raul Antonio</td></tr>
                      <tr style={styles.tr}><td style={styles.tdScope}>Canal de Comunicação com o DPO</td><td style={styles.td}>dpo@quita.app</td></tr>
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {secaoAtiva === 's2' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>02</span>
                  <h2 style={styles.sectionTitle}>Dados Pessoais Coletados e Formas de Coleta</h2>
                </div>
                <p style={styles.p}>A plataforma Quita coleta e trata um conjunto estrito de dados pessoais, limitando-se ao mínimo necessário para a execução das suas funcionalidades, em estrita observância ao princípio da necessidade (Art. 6º, inciso III da LGPD). Os dados e suas respectivas origens compreendem:</p>
                
                <h3 style={styles.subTitle}>a) Dados Cadastrais e de Autenticação fornecidos diretamente pelo usuário:</h3>
                <ul style={styles.ul}>
                  <li>Nome completo do titular de dados;</li>
                  <li>Endereço de correio eletrônico (e-mail) ativo;</li>
                  <li>Senha pessoal de acesso (armazenada de forma irreversível por meio de hash criptográfico baseado no algoritmo bcrypt com salt aleatório);</li>
                  <li>Número de inscrição no Cadastro de Pessoas Físicas (CPF). <span style={styles.textDanger}>Nota de Segurança Crítica:</span> Este dado é submetido a criptografia simétrica em repouso através do algoritmo AES-256-CBC antes do armazenamento na persistência de dados, impossibilitando sua leitura direta em caso de vazamento perimetral do banco.</li>
                </ul>

                <h3 style={styles.subTitle}>b) Dados Financeiros fornecidos pelo usuário ou importados via Open Finance:</h3>
                <ul style={styles.ul}>
                  <li>Valor total da renda mensal líquida declarada;</li>
                  <li>Lista de dívidas ativas, contendo: nome da instituição credora, valor nominal consolidado do débito, taxa de juros informada e data original de vencimento.</li>
                </ul>

                <h3 style={styles.subTitle}>c) Dados de Acesso Técnicos coletados de forma automatizada:</h3>
                <ul style={styles.ul}>
                  <li>Endereço de IP (Internet Protocol) de origem, data e horário (timestamp) de cada requisição efetuada, tipo de navegador utilizado e sistema operacional do dispositivo de acesso.</li>
                </ul>
              </section>
            )}

            {secaoAtiva === 's3' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>03</span>
                  <h2 style={styles.sectionTitle}>Finalidades e Bases Legais do Tratamento</h2>
                </div>
                <p style={styles.p}>O tratamento de dados realizado pela Quita possui finalidades legítimas, explícitas e informadas, amparando-se nas seguintes bases legais estabelecidas pelo Artigo 7º da LGPD:</p>
                
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <thead>
                      <tr style={styles.theadTr}>
                        <th style={styles.th}>Operação / Finalidade</th>
                        <th style={styles.th}>Dados Tratados</th>
                        <th style={styles.th}>Base Legal Aplicável</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={styles.tr}>
                        <td style={styles.tdScope}><strong>Criação de Conta e Autenticação</strong></td>
                        <td style={styles.td}>Nome, e-mail, senha hashed.</td>
                        <td style={styles.td}>Execução de Contrato / Procedimentos Preliminares (Art. 7º, V).</td>
                      </tr>
                      <tr style={styles.tr}>
                        <td style={styles.tdScope}><strong>Cálculo do Plano de Quitação Saudável</strong></td>
                        <td style={styles.td}>Renda mensal, valor das dívidas, credores, juros.</td>
                        <td style={styles.td}>Consentimento expresso e destacado do titular (Art. 7º, I).</td>
                      </tr>
                      <tr style={styles.tr}>
                        <td style={styles.tdScope}><strong>Segurança e Prevenção à Fraude</strong></td>
                        <td style={styles.td}>CPF (criptografado), Endereço IP, Logs de acesso.</td>
                        <td style={styles.td}>Legítimo Interesse do Controlador (Art. 7º, IX) e Prevenção à Fraude (Art. 7º, X).</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ ...styles.alert, ...styles.alertWarn }}>
                  <div style={styles.alertTitle}>Vedação ao Tratamento Secundário</div>
                  A Quita <strong>proíbe terminantemente</strong> a utilização dos dados pessoais para fins comerciais secundários, tais como a venda de mailings, o compartilhamento de perfis econômicos com agências de score de crédito ou a exibição de publicidade direcionada.
                </div>
              </section>
            )}

            {secaoAtiva === 's4' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>04</span>
                  <h2 style={styles.sectionTitle}>Segurança da Informação e Arquitetura Tecnológica</h2>
                </div>
                <p style={styles.p}>Adotamos medidas técnicas, administrativas e organizacionais aptas a proteger os dados pessoais de acessos não autorizados e de situações acidentais ou ilícitas de destruição, perda, alteração, comunicação ou difusão (Art. 46 da LGPD). Os controles ativos de segurança compreendem:</p>
                
                <div style={styles.layer}>
                  <div style={styles.layerNum}>1</div>
                  <div>
                    <div style={styles.layerTitle}>Criptografia em Trânsito</div>
                    <div style={styles.layerDesc}>Todas as comunicações entre o dispositivo do usuário e a infraestrutura do aplicativo utilizam o protocolo criptográfico HTTPS sob a especificação TLS 1.3, garantindo o sigilo dos pacotes de rede. HSTS (HTTP Strict Transport Security) está ativado em produção.</div>
                  </div>
                </div>

                <div style={styles.layer}>
                  <div style={styles.layerNum}>2</div>
                  <div>
                    <div style={styles.layerTitle}>Isolamento Lógico via Banco de Dados (Supabase RLS)</div>
                    <div style={styles.layerDesc}>A infraestrutura do banco de dados PostgreSQL hospedado no Supabase possui a funcionalidade Row Level Security (RLS) habilitada por padrão em todas as tabelas. Isso significa que as consultas SQL são isoladas estritamente ao identificador único do usuário (UUID do JWT), impedindo que falhas de lógica no frontend resultem em vazamento de dados horizontais entre usuários distintos.</div>
                  </div>
                </div>

                <div style={styles.layer}>
                  <div style={styles.layerNum}>3</div>
                  <div>
                    <div style={styles.layerTitle}>Criptografia Simétrica a Nível de Aplicação</div>
                    <div style={styles.layerDesc}>Campos altamente sensíveis, como o CPF, passam por processo de cifra na camada serverless antes de tocar o disco de persistência. A chave de encriptação é rotacionada e gerenciada via variáveis de ambiente seguras hospedadas na Vercel.</div>
                  </div>
                </div>
              </section>
            )}

            {secaoAtiva === 's5' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>05</span>
                  <h2 style={styles.sectionTitle}>Compartilhamento de Dados com Terceiros</h2>
                </div>
                <p style={styles.p}>Para fins puramente operacionais e viabilização técnica da plataforma conectada, os dados pessoais estruturados podem ser compartilhados ou processados pelas seguintes entidades na qualidade de Operadores de Tratamento (Art. 5º, inciso VII da LGPD):</p>
                
                <ul style={styles.ul} style={{listStyle: 'none', padding: 0}}>
                  <li style={{marginBottom: 10, padding: 8, background: '#f8fafc', borderRadius: 6}}>
                    <strong>Supabase, Inc. (Espanha/EUA):</strong> Provedor de infraestrutura de banco de dados baseado em nuvem, autenticação federada e armazenamento de objetos. Certificações de segurança ativas: SOC 2 Type II e conformidade com GDPR.
                  </li>
                  <li style={{marginBottom: 10, padding: 8, background: '#f8fafc', borderRadius: 6}}>
                    <strong>Vercel, Inc. (EUA):</strong> Plataforma responsável pela hospedagem do frontend do ecossistema e execução das funções serverless de backend em infraestrutura isolada global.
                  </li>
                  <li style={{padding: 8, background: '#f8fafc', borderRadius: 6}}>
                    <strong>Pluggy Ltda. (Brasil):</strong> Agregador de dados Open Finance. Atua estritamente caso o usuário opte por realizar a sincronização automática de contas, operando sob as regras de segurança regulamentadas pelo Banco Central do Brasil.
                  </li>
                </ul>
              </section>
            )}

            {secaoAtiva === 's6' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>06</span>
                  <h2 style={styles.sectionTitle}>Direitos do Titular de Dados</h2>
                </div>
                <p style={styles.p}>Em conformidade com o Artigo 18 da LGPD, a plataforma Quita assegura aos usuários a possibilidade de exercerem, de forma gratuita e mediante requisição facilitada, os seguintes direitos:</p>
                <ul style={styles.ul}>
                  <li><strong>Confirmação e Acesso:</strong> Confirmação da existência de tratamento e o acesso imediato aos dados pessoais armazenados na plataforma através da interface de configurações.</li>
                  <li><strong>Correção:</strong> Solicitação de retificação instantânea de dados incompletos, inexatos ou desatualizados diretamente pelo formulário de perfil.</li>
                  <li><strong>Eliminação e Anonimização:</strong> Eliminação completa de todos os dados tratados com base no consentimento, executada de forma nativa por meio da ação "Excluir Conta", disparando o efeito cascata no banco PostgreSQL.</li>
                  <li><strong>Portabilidade:</strong> Direito de exportar seus dados em formato estruturado (JSON) para transferência a outro fornecedor de serviços, bastando acionar o painel correspondente.</li>
                </ul>
                <p style={styles.p} style={{marginTop: 10}}>Requisições complexas ou dúvidas operacionais devem ser direcionadas ao correio do Encarregado (dpo@quita.app), sendo respondidas no prazo regulamentar máximo de 15 (quinze) dias úteis.</p>
              </section>
            )}

            {secaoAtiva === 's7' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>07</span>
                  <h2 style={styles.sectionTitle}>Retenção e Eliminação dos Dados Pessoais</h2>
                </div>
                <p style={styles.p}>Os dados pessoais tratados pela Quita permanecem armazenados nos sistemas produtivos exclusivamente pelo período em que a conta do usuário estiver ativa e operacional na plataforma.</p>
                <p style={styles.p}>No momento do encerramento da conta pelo titular:</p>
                <ul style={styles.ul}>
                  <li>Todos os registros de dados cadastrais, perfil financeiro e histórico de dívidas associados ao UUID do usuário são removidos de maneira definitiva das tabelas operacionais em tempo real;</li>
                  <li>Cópias de segurança e logs residuais em servidores de backup passam por processo automatizado de purga completa em um ciclo máximo de 7 (sete) dias corridos;</li>
                  <li>Registros de conexão (Endereço IP, data e hora) são retidos obrigatoriamente pelo prazo de 6 (seis) meses para estrito cumprimento da obrigação legal disposta no Artigo 15 da Lei nº 12.965/2014 (Marco Civil da Internet).</li>
                </ul>
              </section>
            )}

            {secaoAtiva === 's8' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>08</span>
                  <h2 style={styles.sectionTitle}>Cookies e Tecnologias de Armazenamento Local</h2>
                </div>
                <p style={styles.p}>A Quita utiliza mecanismos de armazenamento local limitados à viabilização estritamente técnica do serviço web fornecido, abstendo-se do uso de cookies comportamentais ou de rastreamento de terceiros (como Facebook Pixel ou Google Analytics). São utilizados:</p>
                <ul style={styles.ul}>
                  <li><strong>Tokens Web JSON (JWT):</strong> Armazenados via LocalStorage ou Cookies HttpOnly criptografados, utilizados exclusivamente para manter a sessão do usuário ativa e autenticada com segurança entre as trocas de rotas no Next.js.</li>
                  <li><strong>Preferências Locais:</strong> Chaves simples de armazenamento local para persistir dados de interface do usuário, tais como a escolha entre o tema visual claro ou escuro.</li>
                </ul>
              </section>
            )}

            {secaoAtiva === 's9' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>09</span>
                  <h2 style={styles.sectionTitle}>Integração Opcional com o ecossistema Open Finance</h2>
                </div>
                <p style={styles.p}>A plataforma disponibiliza funcionalidade de captura automática de obrigações financeiras por meio de APIs seguras de Open Finance (agregadas via parceiro Pluggy). Esta jornada é **100% opcional** e condicionada a fluxo de consentimento autônomo.</p>
                <p style={styles.p}>Os dados de faturas de cartão de crédito e contratos de empréstimos obtidos através deste mecanismo são empregados unicamente para popular a matriz de dívidas do próprio painel do usuário e calcular o plano de amortização sugerido pela Quita. O usuário pode revogar este acesso e apagar as credenciais conectadas a qualquer momento no menu de integrações.</p>
              </section>
            )}

            {secaoAtiva === 's10' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>10</span>
                  <h2 style={styles.sectionTitle}>Tratamento de Dados de Menores de Idade</h2>
                </div>
                <p style={styles.p}>A plataforma Quita foi desenhada para a gestão de obrigações civis e capacidade financeira própria, sendo seu uso restrito e direcionado **exclusivamente para indivíduos com idade igual ou superior a 18 (dezoito) anos**.</p>
                <p style={styles.p}>Não coletamos intencionalmente dados de crianças ou adolescentes. Caso o sistema de auditoria ou o DPO identifique a criação de contas por indivíduos menores de idade, os registros associados serão sumariamente eliminados das bases de dados sem direito a aviso prévio.</p>
              </section>
            )}

            {secaoAtiva === 's11' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>11</span>
                  <h2 style={styles.sectionTitle}>Alterações nesta Política de Privacidade</h2>
                </div>
                <p style={styles.p}>Como este documento reflete uma plataforma tecnológica em contínuo aprimoramento e alinhamento com resoluções da ANPD (Autoridade Nacional de Proteção de Dados), esta Política de Privacidade poderá ser alterada a qualquer momento.</p>
                <p style={styles.p}>Modificações estruturais ou significativas nas finalidades de tratamento de dados serão informadas aos usuários com antecedência mínima de 15 (quinze) dias através de avisos em destaque no painel de controle (dashboard) do aplicativo e envio de e-mail informativo, permitindo que o titular revise os termos e decida sobre a manutenção do consentimento.</p>
              </section>
            )}

            {secaoAtiva === 's12' && (
              <section style={styles.section}>
                <div style={styles.sectionHeader}>
                  <span style={styles.sectionNumber}>12</span>
                  <h2 style={styles.sectionTitle}>Termo de Consentimento Livre, Explicito e Destacado</h2>
                </div>
                <p style={styles.p}>Ao marcar o checkbox "Li e concordo" localizado na base deste painel interativo, você manifesta sua concordância livre, expressa, informada e inequívoca (Art. 5º, inciso XII c/c Art. 7º, inciso I da LGPD) com os termos desta Política de Privacidade.</p>
                <div style={styles.consentBox}>
                  <p style={{fontWeight: 600, marginBottom: 8}}>Você declara formalmente que:</p>
                  <ul style={styles.consentList}>
                    <li style={{marginBottom: 6}}>✓ Possui plena capacidade civil e idade igual ou superior a 18 anos completos na data deste aceite;</li>
                    <li style={{marginBottom: 6}}>✓ Consente de forma ativa com a coleta e tratamento de sua renda declarada e lista de dívidas informadas para a finalidade única de processar e exibir a simulação do Plano de Quitação Saudável;</li>
                    <li style={{marginBottom: 6}}>✓ Compreende que a criptografia aplicada ao CPF protege a integridade de sua identidade contra leituras não autorizadas em repositórios persistentes;</li>
                    <li>✓ Foi expressamente informado sobre a total gratuidade e sobre todos os seus direitos como titular conforme o Art. 18 da LGPD, incluindo a revogabilidade imediata deste consentimento através da exclusão definitiva da sua conta.</li>
                  </ul>
                  <div style={styles.consentNote}>
                    O registro digital deste consentimento (timestamp, endereço IP e hash de confirmação) é armazenado de forma imutável no campo <code style={styles.code}>lgpd_aceito</code> na tabela de perfis de usuário do banco de dados, compondo os logs de auditoria do sistema para fins de cumprimento do Artigo 8º, §5º da LGPD.
                  </div>
                </div>
              </section>
            )}

          </main>

          {/* RODAPÉ E BOTÕES DE AÇÃO DO SEU APP */}
          <div style={styles.modalFooterActions}>
            <label style={styles.checkboxWrap}>
              <input 
                type="checkbox" 
                checked={checked} 
                onChange={e => setChecked(e.target.checked)} 
              />
              <span style={{ fontSize: '12px', color: 'var(--text)', lineHeight: '1.4' }}>
                Li, compreendi e aceito integralmente os termos da LGPD e o tratamento dos meus dados descritos acima.
              </span>
            </label>

            <div style={styles.btnGroup}>
              <button 
                className="btn btn-primary" 
                disabled={!checked} 
                onClick={onConfirm}
                style={{ flex: 1, margin: 0 }}
              >
                Confirmar e continuar
              </button>
              <button 
                className="btn btn-ghost" 
                onClick={onClose} 
                style={{ margin: 0 }}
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

const styles = {
  modalBoxOverride: {
    maxHeight: '90vh',
    padding: '16px 12px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  appContainer: {
    width: '100%',
    maxWidth: '420px',
    margin: '0 auto',
    backgroundColor: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    height: '100%',
    borderRadius: '12px'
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
    color: 'rgba(255,255,255,0.5)',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#fff',
    fontSize: '16px',
    cursor: 'pointer'
  },
  headerHero: {
    paddingTop: '8px',
  },
  heroTitle: {
    fontSize: '14px',
    fontWeight: '700',
    marginBottom: '6px',
  },
  headerBadges: {
    display: 'flex',
    gap: '4px',
  },
  badge: {
    fontSize: '9px',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  badgeTeal: {
    background: 'rgba(13,184,150,0.2)',
    color: '#0db896',
  },
  badgeWhite: {
    background: 'rgba(255,255,255,0.1)',
    color: 'rgba(255,255,255,0.7)',
  },
  dpoBar: {
    background: '#102848',
    color: '#ffffff',
    fontSize: '10px',
    padding: '6px 12px',
  },
  navContainer: {
    padding: '8px 4px',
    background: '#f8fafc',
    borderBottom: '1px solid #e2e8f0',
  },
  navScroll: {
    display: 'flex',
    gap: '6px',
    overflowX: 'auto',
    paddingBottom: '4px',
  },
  navButton: {
    whiteSpace: 'nowrap',
    padding: '4px 10px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    background: '#ffffff',
    color: '#4a5568',
    fontSize: '11px',
    cursor: 'pointer',
  },
  navButtonActive: {
    background: '#0a1f3c',
    color: '#ffffff',
    borderColor: '#0a1f3c',
  },
  navButtonNum: {
    fontWeight: '700',
    color: '#0db896'
  },
  content: {
    padding: '12px 4px',
    overflowY: 'auto',
    flex: 1,
    maxHeight: '340px' // Segura o scroll interno perfeitamente
  },
  section: {
    animation: 'fadeIn 0.1s ease-in-out',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginBottom: '8px',
  },
  sectionNumber: {
    color: '#0db896',
    fontWeight: '700',
    fontSize: '12px',
  },
  sectionTitle: {
    fontSize: '13px',
    fontWeight: '700',
  },
  subTitle: {
    fontSize: '12px',
    fontWeight: '700',
    marginTop: '10px',
    marginBottom: '4px',
    color: '#1a2332'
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
    marginBottom: '10px'
  },
  tableWrap: {
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    overflow: 'hidden',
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
    padding: '6px',
  },
  tr: {
    borderBottom: '1px solid #e2e8f0',
  },
  tdScope: {
    padding: '6px',
    background: '#f1f5f9',
    width: '35%',
    fontWeight: '600'
  },
  td: {
    padding: '6px',
    color: '#4a5568',
  },
  textDanger: {
    color: '#c0392b',
    fontWeight: '600',
  },
  alert: {
    padding: '10px',
    borderRadius: '6px',
    fontSize: '11px',
    marginBottom: '10px',
    borderLeft: '3px solid',
  },
  alertWarn: {
    background: '#fffbeb',
    borderColor: '#d97706',
    color: '#78350f',
  },
  alertTitle: {
    fontWeight: '700',
    marginBottom: '2px',
  },
  layer: {
    display: 'flex',
    gap: '8px',
    padding: '8px',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    marginBottom: '6px',
    background: '#f8fafc',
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
    fontSize: '10px'
  },
  layerTitle: {
    fontWeight: '700',
    fontSize: '12px',
  },
  layerDesc: {
    fontSize: '11px',
    color: '#718096',
    lineHeight: '1.4'
  },
  consentBox: {
    background: '#0a1f3c',
    color: '#ffffff',
    borderRadius: '6px',
    padding: '12px',
    fontSize: '11px',
  },
  consentList: {
    listStyle: 'none',
    padding: 0,
  },
  consentNote: {
    marginTop: '10px',
    borderTop: '1px solid rgba(255,255,255,0.1)',
    paddingTop: '8px',
    fontSize: '10px',
    color: 'rgba(255,255,255,0.4)',
  },
  code: {
    background: 'rgba(255,255,255,0.1)',
    padding: '1px 4px',
    borderRadius: '3px',
  },
  modalFooterActions: {
    borderTop: '1px solid var(--border)',
    paddingTop: '12px',
    marginTop: 'auto',
    backgroundColor: '#ffffff',
    flexShrink: 0
  },
  checkboxWrap: {
    display: 'flex',
    gap: '8px',
    alignItems: 'flex-start',
    cursor: 'pointer',
    marginBottom: '12px'
  },
  btnGroup: {
    display: 'flex',
    gap: '8px'
  }
};
