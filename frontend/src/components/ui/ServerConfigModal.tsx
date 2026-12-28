import React, { useState } from 'react';
import axios from 'axios';
import { CheckCircle2, Server, XCircle } from 'lucide-react';
import { Modal } from './Modal';
import { getApiBaseUrl, getCustomServerUrl, setCustomServerUrl } from '../../services/api';
import toast from 'react-hot-toast';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const ServerConfigModal: React.FC<Props> = ({ open, onClose }) => {
  const [url, setUrl] = useState(() => getCustomServerUrl());
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [statusMsg, setStatusMsg] = useState('');

  const normalizeRoot = (raw: string) =>
    raw.trim().replace(/\/+$/, '').replace(/\/api$/i, '');

  const handleTest = async () => {
    const target = normalizeRoot(url) ? `${normalizeRoot(url)}/api/health` : `${getApiBaseUrl()}/health`;
    setTesting(true);
    setStatus('idle');
    try {
      const res = await axios.get(target, { timeout: 10000 });
      if (res.data?.status === 'UP') {
        setStatus('ok');
        setStatusMsg(`Connected to ${target}`);
      } else {
        setStatus('fail');
        setStatusMsg('Server responded, but health status was not UP.');
      }
    } catch {
      setStatus('fail');
      setStatusMsg(`Cannot reach ${target}. Check the URL and make sure your backend is running.`);
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomServerUrl(url);
    toast.success(url.trim() ? 'Backend server URL saved!' : 'Reset to default server URL');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Backend Server URL"
      subtitle="Connect this app directly to your cloud backend (Render / Railway) or laptop Wi-Fi IP."
      size="sm"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="label">Server Base URL</label>
          <input
            className="input font-mono text-xs"
            placeholder="https://tasksphere-backend.onrender.com"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setStatus('idle');
            }}
          />
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Active API: <span className="font-mono break-all">{normalizeRoot(url) ? `${normalizeRoot(url)}/api` : getApiBaseUrl()}</span>
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-3 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <Server className="h-3.5 w-3.5 text-teal-600" /> Examples:
          </p>
          <p className="font-mono">• Cloud: https://your-app.onrender.com</p>
          <p className="font-mono">• Same Wi-Fi: http://192.168.1.10:8080</p>
        </div>

        {status !== 'idle' && (
          <div
            className={`flex items-start gap-2 rounded-lg p-2.5 text-xs ${
              status === 'ok'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            }`}
          >
            {status === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 shrink-0 mt-0.5" />}
            <span className="break-all">{statusMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2">
          <button type="button" className="btn-secondary text-xs" onClick={handleTest} disabled={testing}>
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
          <div className="flex gap-2">
            {url && (
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => {
                  setUrl('');
                  setCustomServerUrl('');
                  setStatus('idle');
                  toast.success('Reset to default URL');
                }}
              >
                Reset
              </button>
            )}
            <button type="submit" className="btn-primary text-xs">
              Save URL
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
