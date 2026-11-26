import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  X, Smartphone, MessageSquare, Users, Info, Mail, UserCircle, CheckCircle2, ShieldCheck, KeyRound, Trash2, AlertTriangle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext.jsx';
import ChangePasswordForm from '../components/ChangePasswordForm.jsx';

const num = (n) => Number(n ?? 0).toLocaleString('pt-BR');

// Valores assumidos quando o tenant não é encontrado
const TENANT_FALLBACK = { plano: 'FREE', max_devices: 1, max_monthly_sms: 300, max_contacts: 100 };

function UsageCard({ icon: Icon, label, used, max, unlimited }) {
  const pct = !unlimited && max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  const bar = pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-yellow-400' : 'bg-success';
  return (
    <div className="card space-y-3">
      <div className="flex items-center gap-2 text-sm text-slate-400"><Icon size={16} className="text-accent" />{label}</div>
      <div className="text-2xl font-bold text-white">
        {num(used)} <span className="text-base font-normal text-slate-400">/ {unlimited ? 'Ilimitados' : max ? num(max) : '∞'}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-bg">
        <div className={`h-full ${bar} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function Profile() {
  const { profile, tenant: ctxTenant, isMaster, refreshProfile, signOut } = useAuth();
  const tenant = ctxTenant ?? TENANT_FALLBACK;
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [authUser, setAuthUser] = useState(null);
  const [usage, setUsage] = useState({ devices: 0, contacts: 0, sms: 0 });
  const [payNotice, setPayNotice] = useState(null); // { ok, text }
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Retorno do Stripe: mostra o aviso, limpa o parâmetro e recarrega os limites (o webhook pode demorar alguns segundos)
  useEffect(() => {
    const result = searchParams.get('pagamento');
    if (!result) return undefined;
    if (result === 'sucesso') {
      setPayNotice({ ok: true, text: 'Pagamento reconhecido! Seus novos limites foram liberados com sucesso.' });
    } else if (result === 'cancelado') {
      setPayNotice({ ok: false, text: 'Pagamento cancelado. Nenhuma cobrança foi feita.' });
    }
    setSearchParams({}, { replace: true });
    if (result !== 'sucesso') return undefined;
    refreshProfile?.();
    const t = setTimeout(() => { refreshProfile?.(); setReloadKey((k) => k + 1); }, 4000);
    return () => clearTimeout(t);
  }, [searchParams, setSearchParams, refreshProfile]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setAuthUser(user);
      if (!user?.id) {
        setLoading(false);
        return;
      }
      const [devices, contacts, rpc] = await Promise.all([
        supabase.from('devices').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('contacts').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.rpc('get_dashboard_analytics'),
      ]);
      setUsage({
        devices: devices.count ?? 0,
        contacts: contacts.count ?? 0,
        sms: rpc.data?.current_month?.sent ?? 0,
      });
      setLoading(false);
    })();
  }, [reloadKey]);

  const handleDeleteOwnAccount = async (e) => {
    e.preventDefault();
    if (isMaster) return;
    if (deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR') {
      setDeleteError('Digite EXCLUIR para confirmar a exclusão permanente da conta.');
      return;
    }
    setDeleteBusy(true);
    setDeleteError('');
    try {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) {
        setDeleteError(error.message);
        setDeleteBusy(false);
        return;
      }
      await signOut();
      navigate('/inicio', { replace: true });
    } catch (err) {
      setDeleteError(err?.message ?? 'Não foi possível excluir a conta.');
      setDeleteBusy(false);
    }
  };

  if (loading) return <p className="text-slate-400">Carregando...</p>;

  const memberSince = authUser?.created_at ? new Date(authUser.created_at).toLocaleDateString('pt-BR') : '—';

  return (
    <div className="space-y-8 max-w-6xl">
      <h1 className="text-2xl font-bold text-white">Perfil / Planos</h1>
      {payNotice && (
        <div className={`card flex items-center gap-2 text-sm ${payNotice.ok ? 'border-success/30 text-success' : 'text-yellow-400'}`}>
          {payNotice.ok ? <CheckCircle2 size={16} /> : <Info size={16} />}{payNotice.text}
          <button type="button" className="ml-auto text-slate-400 hover:text-white" onClick={() => setPayNotice(null)}><X size={14} /></button>
        </div>
      )}

      <section className="card flex flex-wrap items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent"><UserCircle size={32} /></div>
        <div>
          <div className="flex items-center gap-2 text-lg font-semibold text-white">
            {profile?.name || authUser?.user_metadata?.name || 'Usuário'}
            {isMaster && <span className="badge bg-yellow-400/15 text-yellow-400"><ShieldCheck size={12} /> Admin Master</span>}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-400"><Mail size={14} />{authUser?.email}</div>
          <div className="text-xs text-slate-500">
            Cliente desde {memberSince}{tenant?.name ? ` · ${tenant.name}` : ''}{!isMaster && tenant?.plano ? ` · Plano ${tenant.plano}` : ''}
          </div>
        </div>
        {!isMaster && <Link to="/planos" className="btn-primary ml-auto">Ver planos</Link>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Uso atual</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <UsageCard icon={Smartphone} label="Aparelhos" used={usage.devices} max={tenant.max_devices} unlimited={isMaster} />
          <UsageCard icon={MessageSquare} label="SMS no mês" used={usage.sms} max={tenant.max_monthly_sms} unlimited={isMaster} />
          <UsageCard icon={Users} label="Contatos" used={usage.contacts} max={tenant.max_contacts} unlimited={isMaster} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <section className="card space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
              <KeyRound size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Alterar Senha</h2>
              <p className="text-xs text-slate-400">Defina uma nova senha de acesso para a sua conta.</p>
            </div>
          </div>

          <ChangePasswordForm
            labels={{
              submitLabel: 'Alterar senha',
              successMessage: 'Senha alterada com sucesso!',
            }}
          />
        </section>

        <section className="card space-y-4 border border-danger/25">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-danger/15 text-danger">
              <Trash2 size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Exclusão de Dados e Conta (LGPD)</h2>
              <p className="text-xs text-slate-400">
                Solicite exclusão parcial do histórico ou remova sua conta permanentemente.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-bg/60 p-3 text-xs text-slate-300 leading-relaxed space-y-2">
            <p>
              Quer excluir apenas seu histórico de SMS/contatos ou registrar uma solicitação formal?
            </p>
            <Link to="/excluir-dados" className="inline-flex items-center gap-1.5 text-accent hover:underline font-medium">
              Abrir formulário de solicitação de exclusão
            </Link>
          </div>

          {isMaster ? (
            <p className="text-xs text-slate-400">
              Contas <strong>Admin Master</strong> não podem ser autoexcluídas por segurança.
            </p>
          ) : (
            <form onSubmit={handleDeleteOwnAccount} className="space-y-3 pt-1">
              <p className="text-xs text-slate-400 leading-relaxed">
                A exclusão imediata apaga permanentemente aparelhos, contatos, campanhas, histórico de SMS, webhooks, tokens de API e seu acesso. Esta ação é irreversível.
              </p>
              <div>
                <label className="label">Digite <span className="text-danger font-bold">EXCLUIR</span> para confirmar</label>
                <input
                  className="input border-danger/30 focus:border-danger"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="EXCLUIR"
                />
              </div>

              {deleteError && (
                <div className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={deleteBusy || deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR'}
                className="btn-danger"
              >
                <Trash2 size={15} />
                {deleteBusy ? 'Excluindo conta...' : 'Excluir minha conta permanentemente'}
              </button>
            </form>
          )}
        </section>
      </div>

      {isMaster && (
        <section className="card flex items-start gap-4 border-yellow-400/40 bg-yellow-400/5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-yellow-400/15 text-yellow-400">
            <ShieldCheck size={26} />
          </div>
          <div className="space-y-2">
            <span className="badge bg-yellow-400/15 text-yellow-400"><ShieldCheck size={12} /> Admin Master</span>
            <h2 className="text-lg font-semibold text-white">Acesso Total - Admin Master</h2>
            <p className="text-sm text-slate-300">
              Esta conta possui privilégios de superadministrador com recursos, envios, contatos e dispositivos sem restrições de cota ou faturamento.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
