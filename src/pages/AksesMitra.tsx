import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Copy, Ban, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AppLayout } from '@/components/AppLayout';
import { useAuth } from '@/lib/authContext';
import { useLiveData } from '@/lib/liveDataContext';
import {
  createPartner,
  deletePartner,
  embedSnippet,
  listPartners,
  updatePartner,
  type Partner,
} from '@/lib/partners/api';

const LIMITS = ['5', '15', '30', '60', 'none'] as const;
const limitLabel = (v: number | null) => (v == null ? 'Tanpa batas' : `${v} menit`);

const wibDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }) : '';
const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
  });

const statusOf = (p: Partner): 'Aktif' | 'Dicabut' | 'Kedaluwarsa' =>
  p.active ? 'Aktif' : p.revoked_at ? 'Dicabut' : 'Kedaluwarsa';

const splitDomains = (s: string) => s.split(/[\s,]+/).filter(Boolean);

type Form = { name: string; domains: string; deviceId: string; limit: string; until: string };

export default function AksesMitra() {
  const { accessToken } = useAuth();
  const { devices } = useLiveData();
  const token = accessToken ?? '';
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState<'add' | Partner | null>(null);
  const [form, setForm] = useState<Form>({ name: '', domains: '', deviceId: '', limit: '15', until: '' });
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Partner | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPartners((await listPartners(token)).partners);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal memuat daftar mitra');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) void load();
  }, [load, token]);

  const deviceName = (id: string) => devices.find((d) => d.id === id)?.name ?? id;

  const openAdd = () => {
    setForm({ name: '', domains: '', deviceId: devices[0]?.id ?? '', limit: '15', until: '' });
    setDialog('add');
  };
  const openEdit = (p: Partner) => {
    setForm({
      name: p.name,
      domains: p.domains.join('\n'),
      deviceId: p.device_id,
      limit: p.max_watch_min == null ? 'none' : String(p.max_watch_min),
      until: wibDate(p.expires_at),
    });
    setDialog(p);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      name: form.name.trim(),
      domains: splitDomains(form.domains),
      device_id: form.deviceId,
      max_watch_min: form.limit === 'none' ? null : Number(form.limit),
      // berlaku sampai akhir hari itu (WIB)
      expires_at: form.until ? new Date(`${form.until}T23:59:59+07:00`).toISOString() : null,
    };
    if (!body.name || body.domains.length === 0 || !body.device_id) {
      toast.error('Isi nama, minimal satu domain, dan kamera');
      return;
    }
    setSaving(true);
    try {
      if (dialog === 'add') {
        await createPartner(token, body);
        toast.success(`Mitra ${body.name} ditambahkan`);
      } else if (dialog) {
        await updatePartner(token, dialog.id, body);
        toast.success('Data mitra diperbarui');
      }
      setDialog(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  };

  const copyEmbed = async (p: Partner) => {
    try {
      await navigator.clipboard.writeText(embedSnippet(p.embed_url));
      toast.success('Kode embed disalin');
    } catch {
      toast.error('Gagal menyalin kode embed');
    }
  };

  const toggleRevoke = async (p: Partner) => {
    const revoke = !p.revoked_at;
    try {
      await updatePartner(token, p.id, { revoked: revoke });
      toast.success(revoke ? `Akses ${p.name} dicabut` : `Akses ${p.name} diaktifkan lagi`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah akses');
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deletePartner(token, toDelete.id);
      toast.success(`Mitra ${toDelete.name} dihapus`);
      setToDelete(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus');
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground sm:text-2xl">Akses Mitra</h1>
            <p className="text-sm text-muted-foreground">
              Kode embed hanya jalan di domain yang didaftarkan, dan pemutar selalu menampilkan lencana SiJagaKali.
            </p>
          </div>
          <Button onClick={openAdd} className="w-full gap-2 sm:w-auto">
            <Plus className="h-4 w-4" />
            Tambah Mitra
          </Button>
        </div>

        <div className="space-y-3">
          {loading ? (
            <div className="rounded-lg border bg-card py-10 text-center text-sm text-muted-foreground">Memuat...</div>
          ) : partners.length === 0 ? (
            <div className="rounded-lg border bg-card py-10 text-center text-sm text-muted-foreground">Belum ada mitra</div>
          ) : (
            partners.map((p) => {
              const status = statusOf(p);
              return (
                <div key={p.id} className="rounded-lg border bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{p.name}</p>
                      <p className="break-all text-xs text-muted-foreground">{p.domains.join(', ')}</p>
                    </div>
                    <Badge variant={status === 'Aktif' ? 'secondary' : 'outline'}>{status}</Badge>
                  </div>
                  <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
                    <div><dt className="inline">Kamera: </dt><dd className="inline text-foreground">{deviceName(p.device_id)}</dd></div>
                    <div><dt className="inline">Batas tonton: </dt><dd className="inline text-foreground">{limitLabel(p.max_watch_min)}</dd></div>
                    <div><dt className="inline">Diputar: </dt><dd className="inline text-foreground">{p.play_count}x</dd></div>
                    <div><dt className="inline">Terakhir: </dt><dd className="inline text-foreground">{p.last_used_at ? formatDate(p.last_used_at) : 'Belum pernah'}</dd></div>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => void copyEmbed(p)}>
                      <Copy className="h-3.5 w-3.5" /> Salin kode embed
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openEdit(p)}>
                      <Pencil className="h-3.5 w-3.5" /> Ubah
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => void toggleRevoke(p)}>
                      {p.revoked_at ? <RotateCcw className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                      {p.revoked_at ? 'Aktifkan lagi' : 'Cabut'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="gap-1.5 text-destructive hover:text-destructive"
                      onClick={() => setToDelete(p)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{dialog === 'add' ? 'Tambah Mitra' : 'Ubah Mitra'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-4 py-2">
              <div>
                <label htmlFor="mitra-nama" className="mb-1 block text-xs font-medium text-muted-foreground">Nama instansi</label>
                <Input id="mitra-nama" value={form.name} maxLength={100} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label htmlFor="mitra-domain" className="mb-1 block text-xs font-medium text-muted-foreground">Domain website</label>
                <Textarea
                  id="mitra-domain"
                  rows={2}
                  value={form.domains}
                  onChange={(e) => setForm({ ...form, domains: e.target.value })}
                  placeholder="pantau-sungai.htw.my.id"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  contoh: pantau-sungai.htw.my.id, tanpa https://. Pisahkan dengan koma atau baris baru.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Kamera</label>
                  <Select value={form.deviceId} onValueChange={(v) => setForm({ ...form, deviceId: v })}>
                    <SelectTrigger aria-label="Kamera"><SelectValue placeholder="Pilih kamera" /></SelectTrigger>
                    <SelectContent>
                      {devices.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Batas tonton per putar</label>
                  <Select value={form.limit} onValueChange={(v) => setForm({ ...form, limit: v })}>
                    <SelectTrigger aria-label="Batas tonton per putar"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {LIMITS.map((v) => (
                        <SelectItem key={v} value={v}>{v === 'none' ? 'Tanpa batas' : `${v} menit`}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Berlaku sampai (opsional)</label>
                <DatePicker
                  value={form.until}
                  onChange={(until) => setForm({ ...form, until })}
                  allowClear
                  placeholder="Tanpa tanggal akhir"
                  minDate={new Date()}
                  yearRange={{ from: new Date().getFullYear(), to: new Date().getFullYear() + 10 }}
                  aria-label="Berlaku sampai"
                />
              </div>
              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={() => setDialog(null)}>Batal</Button>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Menyimpan...' : dialog === 'add' ? 'Tambahkan' : 'Simpan Perubahan'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus mitra?</AlertDialogTitle>
              <AlertDialogDescription>
                {toDelete ? `Kode embed ${toDelete.name} berhenti berfungsi dan tidak bisa dikembalikan.` : ''}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  void confirmDelete();
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Hapus
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AppLayout>
  );
}
