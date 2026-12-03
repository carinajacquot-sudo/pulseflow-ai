'use client';

import React, { FC, useCallback, useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { PulseFlowLogo } from '@gitroom/frontend/components/autopilot/pulseflow.brand';

type TabKey = 'strategy' | 'planner' | 'video' | 'optimizer' | 'byok';

interface BrandProfile {
  brandName: string;
  industry: string;
  targetAudience: string;
  toneOfVoice: string;
  goals: string[];
  autopilotMode: 'MANUAL' | 'SEMI_AUTOPILOT' | 'FULL_AUTOPILOT';
  postsPerWeek: number;
  preferredPlatforms: string[];
}

export const AutopilotDashboard: FC = () => {
  const customFetch = useFetch();
  const [activeTab, setActiveTab] = useState<TabKey>('strategy');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [quotas, setQuotas] = useState<any>(null);

  // Brand & Strategy State
  const [brand, setBrand] = useState<BrandProfile>({
    brandName: '',
    industry: '',
    targetAudience: '',
    toneOfVoice: 'Professionnel, moderne et engageant',
    goals: ['Notoriété', 'Acquisition clients', 'Engagement vidéo'],
    autopilotMode: 'SEMI_AUTOPILOT',
    postsPerWeek: 5,
    preferredPlatforms: ['tiktok', 'instagram', 'youtube', 'linkedin'],
  });
  const [strategies, setStrategies] = useState<any[]>([]);

  // 30-Day Planner State
  const [plans, setPlans] = useState<any[]>([]);
  const [platformFilter, setPlatformFilter] = useState<string>('all');

  // Video Factory State
  const [videos, setVideos] = useState<any[]>([]);
  const [videoIdea, setVideoIdea] = useState('');
  const [videoDuration, setVideoDuration] = useState(45);
  const [audioPreviews, setAudioPreviews] = useState<Record<string, string>>({});

  // Optimizer & A/B Test State
  const [insights, setInsights] = useState<any[]>([]);
  const [abTopic, setAbTopic] = useState('');
  const [abPlatform, setAbPlatform] = useState('tiktok');

  // BYOK State
  const [keys, setKeys] = useState<any[]>([]);
  const [newProvider, setNewProvider] = useState('openai');
  const [newLabel, setNewLabel] = useState('Clé principale');
  const [newApiKey, setNewApiKey] = useState('');

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 5000);
  };

  const loadAll = useCallback(async () => {
    try {
      const [bRes, sRes, pRes, vRes, iRes, kRes, qRes] = await Promise.all([
        customFetch('/autopilot/brand'),
        customFetch('/autopilot/strategies'),
        customFetch('/autopilot/planner'),
        customFetch('/autopilot/video-factory'),
        customFetch('/autopilot/optimizer/insights'),
        customFetch('/autopilot/byok'),
        customFetch('/autopilot/quotas'),
      ]);

      if (bRes.ok) {
        const bData = await bRes.json();
        if (bData && bData.brandName) setBrand(bData);
      }
      if (sRes.ok) setStrategies(await sRes.json());
      if (pRes.ok) setPlans(await pRes.json());
      if (vRes.ok) setVideos(await vRes.json());
      if (iRes.ok) setInsights(await iRes.json());
      if (kRes.ok) setKeys(await kRes.json());
      if (qRes.ok) setQuotas(await qRes.json());
    } catch {
      // Initial empty state
    }
  }, [customFetch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/brand', {
        method: 'POST',
        body: JSON.stringify(brand),
      });
      if (res.ok) {
        setBrand(await res.json());
        notify('Profil de marque et mode Autopilote enregistrés.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateStrategy = async () => {
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/strategy/generate', {
        method: 'POST',
      });
      if (res.ok) {
        const created = await res.json();
        setStrategies((prev) => [created, ...prev]);
        await loadAll();
        notify('Nouvelle stratégie marketing IA générée !');
      } else {
        notify('Enregistrez d’abord votre profil de marque.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate30Days = async () => {
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/planner/generate-30-days', {
        method: 'POST',
      });
      if (res.ok) {
        const created = await res.json();
        setPlans((prev) => [created, ...prev]);
        await loadAll();
        notify('Calendrier éditorial de 30 jours généré !');
      } else {
        notify('Enregistrez d’abord votre profil de marque.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleItem = async (itemId: string) => {
    setLoading(true);
    try {
      const res = await customFetch(`/autopilot/planner/items/${itemId}/schedule`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      if (res.ok) {
        await loadAll();
        notify('Post créé et programmé dans la file Postiz !');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoIdea.trim()) return;
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/video-factory/create', {
        method: 'POST',
        body: JSON.stringify({
          ideaPrompt: videoIdea,
          targetDuration: videoDuration,
          aspectRatio: '9:16',
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setVideos((prev) => [created, ...prev]);
        setVideoIdea('');
        await loadAll();
        notify('Script, storyboard et sous-titres SRT générés !');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdaptVideo = async (projectId: string) => {
    setLoading(true);
    try {
      const res = await customFetch(`/autopilot/video-factory/${projectId}/adapt`, {
        method: 'POST',
      });
      if (res.ok) {
        const updated = await res.json();
        setVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
        notify('Vidéo adaptée en TikTok, Reels, Shorts, LinkedIn et Carrousel !');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateVoice = async (projectId: string) => {
    setLoading(true);
    try {
      const res = await customFetch(
        `/autopilot/video-factory/${projectId}/generate-voice`,
        { method: 'POST' }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.audioDataUri) {
          setAudioPreviews((prev) => ({ ...prev, [projectId]: data.audioDataUri }));
          notify('Voix off ElevenLabs générée avec succès !');
        } else {
          notify(data.message || 'Configurez votre clé ElevenLabs dans BYOK.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRenderVideo = async (projectId: string) => {
    setLoading(true);
    try {
      const res = await customFetch(`/autopilot/video-factory/${projectId}/render`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        await loadAll();
        notify(data.message || 'Rendu vidéo déclenché.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAssembleMp4 = async (projectId: string) => {
    setLoading(true);
    try {
      const res = await customFetch(
        `/autopilot/video-factory/${projectId}/assemble-mp4`,
        { method: 'POST' }
      );
      if (res.ok) {
        const data = await res.json();
        await loadAll();
        notify(data.message || 'Assemblage MP4 FFmpeg terminé.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRunAutopilotNow = async () => {
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/cron/run-now', {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        await loadAll();
        notify(
          `Cycle Full Autopilote exécuté (${data.processedBrands} marque(s) traitée(s)).`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRunOptimizer = async () => {
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/optimizer/analyze', {
        method: 'POST',
      });
      if (res.ok) {
        const created = await res.json();
        setInsights((prev) => [...created, ...prev]);
        notify('Analyse IA et veille des tendances terminées !');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAbTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!abTopic.trim()) return;
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/optimizer/ab-test', {
        method: 'POST',
        body: JSON.stringify({ topic: abTopic, platform: abPlatform }),
      });
      if (res.ok) {
        const created = await res.json();
        setInsights((prev) => [created, ...prev]);
        setAbTopic('');
        notify('Variantes A/B générées !');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newApiKey.trim()) return;
    setLoading(true);
    try {
      const res = await customFetch('/autopilot/byok', {
        method: 'POST',
        body: JSON.stringify({
          provider: newProvider,
          label: newLabel,
          apiKey: newApiKey,
        }),
      });
      if (res.ok) {
        setNewApiKey('');
        await loadAll();
        notify(`Clé API ${newProvider.toUpperCase()} enregistrée et chiffrée AES-256.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteKey = async (provider: string) => {
    await customFetch(`/autopilot/byok/${provider}`, { method: 'DELETE' });
    await loadAll();
    notify(`Clé ${provider.toUpperCase()} supprimée.`);
  };

  const handleWhopCheckout = async (plan: 'starter' | 'pro' | 'business') => {
    setLoading(true);
    try {
      const res = await customFetch('/whop/checkout', {
        method: 'POST',
        body: JSON.stringify({ plan }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.purchaseUrl) {
          window.open(data.purchaseUrl, '_blank', 'noopener,noreferrer');
          notify(`Checkout Whop ouvert pour le plan ${plan.toUpperCase()}.`);
        }
      } else {
        const err = await res.json().catch(() => ({}));
        notify(
          err.message ||
            'Configurez WHOP_API_KEY et vos WHOP_PLAN_*_ID dans les variables d’environnement.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const latestPlan = plans[0];
  const filteredItems =
    latestPlan?.items?.filter(
      (i: any) => platformFilter === 'all' || i.platform === platformFilter
    ) || [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col gap-6">
        {/* Top Bar — PulseFlow AI */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <PulseFlowLogo />
            <div className="h-8 w-px bg-slate-200 hidden md:block" />
            <p className="text-sm text-slate-500 hidden md:block">
              Stratégie autonome · Calendrier 30j · Usine Vidéo IA · BYOK
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Mode : {brand.autopilotMode}
            </span>
            <button
              onClick={handleRunAutopilotNow}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition"
            >
              Lancer Autopilote
            </button>
            {quotas && (
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                Plan {quotas.tier} · {quotas.usage.connectedChannels} réseaux connectés
              </span>
            )}
            {loading && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                Traitement IA...
              </span>
            )}
          </div>
        </div>

        {/* Live Quotas Row */}
        {quotas && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: 'Stratégies IA',
                val: `${quotas.usage.strategies} / ${quotas.limits.strategies}`,
              },
              {
                label: 'Plans 30 jours',
                val: `${quotas.usage.plans} / ${quotas.limits.plans}`,
              },
              {
                label: 'Vidéos IA',
                val: `${quotas.usage.videos} / ${quotas.limits.videos}`,
              },
              {
                label: 'Clés BYOK actives',
                val: `${quotas.usage.byokKeys}`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
              >
                <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                <div className="text-xl font-bold text-slate-900 mt-1">{stat.val}</div>
              </div>
            ))}
          </div>
        )}

        {statusMsg && (
          <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium shadow-sm">
            {statusMsg}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm w-fit">
          {[
            { id: 'strategy', label: '1. Stratégie & Marque' },
            { id: 'planner', label: '2. Planificateur 30 Jours' },
            { id: 'video', label: '3. Usine Vidéo IA' },
            { id: 'optimizer', label: '4. Optimisation & A/B' },
            { id: 'byok', label: '5. Clés BYOK & Offres' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabKey)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: BRAND & STRATEGY */}
        {activeTab === 'strategy' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveBrand}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4"
            >
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Profil de marque & Autopilote
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configurez votre marque pour que l’agent construise votre stratégie.
                </p>
              </div>
              <input
                className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Nom de la marque (ex: PulseFlow AI)"
                value={brand.brandName}
                onChange={(e) => setBrand({ ...brand, brandName: e.target.value })}
                required
              />
              <input
                className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Secteur d'activité (ex: SaaS B2B, Coaching, E-commerce)"
                value={brand.industry}
                onChange={(e) => setBrand({ ...brand, industry: e.target.value })}
                required
              />
              <input
                className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Audience cible (ex: Fondateurs, créateurs & PME)"
                value={brand.targetAudience}
                onChange={(e) =>
                  setBrand({ ...brand, targetAudience: e.target.value })
                }
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={brand.autopilotMode}
                  onChange={(e) =>
                    setBrand({
                      ...brand,
                      autopilotMode: e.target.value as BrandProfile['autopilotMode'],
                    })
                  }
                >
                  <option value="MANUAL">Manuel (validation)</option>
                  <option value="SEMI_AUTOPILOT">Semi-Autopilote</option>
                  <option value="FULL_AUTOPILOT">Full Autopilote</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  value={brand.postsPerWeek}
                  onChange={(e) =>
                    setBrand({ ...brand, postsPerWeek: Number(e.target.value) })
                  }
                  placeholder="Posts / semaine"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition"
                >
                  Enregistrer la marque
                </button>
                <button
                  type="button"
                  onClick={handleGenerateStrategy}
                  className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium shadow-sm transition"
                >
                  Générer la stratégie IA
                </button>
              </div>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Stratégie Marketing Active
              </h2>
              {strategies[0] ? (
                <div className="flex flex-col gap-3 text-sm">
                  <div className="font-semibold text-indigo-700 text-base">
                    {strategies[0].title}
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    {strategies[0].summary}
                  </p>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    {strategies[0].pillars?.map((p: any, i: number) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                      >
                        <div className="font-semibold text-slate-900">
                          {p.name}{' '}
                          <span className="text-indigo-600">({p.percentage}%)</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {p.description}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Enregistrez votre profil de marque puis cliquez sur « Générer la stratégie IA ».
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 30-DAY PLANNER */}
        {activeTab === 'planner' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-2">
                {['all', 'tiktok', 'instagram', 'youtube', 'linkedin'].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPlatformFilter(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase transition ${
                      platformFilter === p
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <button
                onClick={handleGenerate30Days}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm"
              >
                Générer un calendrier de 30 jours
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item: any) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold">Jour {item.dayNumber}</span>
                      <span className="uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                        {item.platform} · {item.format}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm text-slate-900 mt-2.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {item.hook}
                    </p>
                    <p className="text-xs text-indigo-600 font-medium mt-2">
                      {item.hashtags}
                    </p>
                  </div>
                  <button
                    onClick={() => handleScheduleItem(item.id)}
                    disabled={item.status === 'SCHEDULED'}
                    className={`w-full py-2 rounded-lg text-xs font-semibold transition ${
                      item.status === 'SCHEDULED'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-slate-900 hover:bg-indigo-600 text-white'
                    }`}
                  >
                    {item.status === 'SCHEDULED'
                      ? 'Programmé dans Postiz ✓'
                      : 'Programmer dans Postiz'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: AI VIDEO FACTORY */}
        {activeTab === 'video' && (
          <div className="flex flex-col gap-6">
            <form
              onSubmit={handleCreateVideo}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row gap-3"
            >
              <input
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Votre idée vidéo (ex: 3 stratégies IA pour générer des clients en automatique)"
                value={videoIdea}
                onChange={(e) => setVideoIdea(e.target.value)}
                required
              />
              <input
                type="number"
                min={15}
                max={180}
                className="w-28 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                value={videoDuration}
                onChange={(e) => setVideoDuration(Number(e.target.value))}
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm"
              >
                Créer Script & Storyboard
              </button>
            </form>

            <div className="grid grid-cols-1 gap-5">
              {videos.map((v: any) => (
                <div
                  key={v.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-base text-slate-900">{v.title}</h3>
                      <span className="text-xs text-slate-500">
                        {v.targetDuration}s · {v.aspectRatio} · Statut : {v.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleGenerateVoice(v.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                      >
                        Voix Off (ElevenLabs)
                      </button>
                      <button
                        onClick={() => handleRenderVideo(v.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        Rendu Vidéo (Runway)
                      </button>
                      <button
                        onClick={() => handleAssembleMp4(v.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Assembler MP4 (FFmpeg)
                      </button>
                      <button
                        onClick={() => handleAdaptVideo(v.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                      >
                        Adapter Multi-Formats
                      </button>
                    </div>
                  </div>

                  {audioPreviews[v.id] && (
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center gap-3">
                      <span className="text-xs font-semibold text-indigo-800">
                        Voix Off générée :
                      </span>
                      <audio controls src={audioPreviews[v.id]} className="h-8" />
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {v.storyboard?.map((s: any) => (
                      <div
                        key={s.scene}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div className="font-semibold text-indigo-700">
                          Scène {s.scene} ({s.duration}s)
                        </div>
                        <div className="text-slate-700 mt-1">{s.visual}</div>
                        <div className="text-slate-500 italic mt-1.5">
                          « {s.narration} »
                        </div>
                      </div>
                    ))}
                  </div>

                  {v.adaptations && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-xs">
                      <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                        <div className="font-semibold text-indigo-900">
                          TikTok / Reels / Shorts
                        </div>
                        <p className="text-slate-700 mt-1">
                          {v.adaptations.tiktok?.caption}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-100">
                        <div className="font-semibold text-sky-900">Post LinkedIn</div>
                        <p className="text-slate-700 mt-1 whitespace-pre-line">
                          {v.adaptations.linkedinPost?.copy}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                        <div className="font-semibold text-emerald-900">
                          Carrousel (5 slides)
                        </div>
                        <ul className="list-disc pl-4 mt-1 text-slate-700">
                          {v.adaptations.carousel?.slides?.map(
                            (sl: string, idx: number) => (
                              <li key={idx}>{sl}</li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: OPTIMIZER, TRENDS & A/B TESTING */}
        {activeTab === 'optimizer' && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Agent d’optimisation & Veille
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Détecte les formats gagnants et tendances de votre niche.
                  </p>
                </div>
                <button
                  onClick={handleRunOptimizer}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
                >
                  Lancer l’analyse IA
                </button>
              </div>

              <form
                onSubmit={handleCreateAbTest}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex gap-2"
              >
                <input
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="Sujet pour A/B Test..."
                  value={abTopic}
                  onChange={(e) => setAbTopic(e.target.value)}
                  required
                />
                <select
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  value={abPlatform}
                  onChange={(e) => setAbPlatform(e.target.value)}
                >
                  <option value="tiktok">TikTok</option>
                  <option value="instagram">Instagram</option>
                  <option value="linkedin">LinkedIn</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
                >
                  Créer A/B
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {insights.map((ins: any) => (
                <div
                  key={ins.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                      {ins.type}
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Impact : {ins.impactScore}/100
                    </span>
                  </div>
                  <h3 className="font-semibold text-sm text-slate-900">
                    {ins.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {ins.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: BYOK & SAAS PLANS */}
        {activeTab === 'byok' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Clés API Personnelles (BYOK — AES-256)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Connectez vos propres comptes IA pour payer vos générations au prix coûtant.
                </p>
              </div>
              <form onSubmit={handleSaveKey} className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <select
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                    value={newProvider}
                    onChange={(e) => setNewProvider(e.target.value)}
                  >
                    <option value="openai">OpenAI (GPT / Scripts)</option>
                    <option value="anthropic">Anthropic (Claude)</option>
                    <option value="elevenlabs">ElevenLabs (Voix IA)</option>
                    <option value="runway">Runway (Vidéo IA)</option>
                    <option value="heygen">HeyGen (Avatars)</option>
                  </select>
                  <input
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
                    placeholder="Libellé"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                  />
                </div>
                <input
                  type="password"
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm"
                  placeholder="Collez votre clé API secrète..."
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium w-fit shadow-sm"
                >
                  Enregistrer la clé
                </button>
              </form>

              <div className="flex flex-col gap-2 mt-2">
                {keys.map((k: any) => (
                  <div
                    key={k.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                  >
                    <div>
                      <span className="font-semibold uppercase text-slate-900">
                        {k.provider}
                      </span>{' '}
                      <span className="text-slate-500 text-xs">
                        ({k.keyPreview})
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteKey(k.provider)}
                      className="text-xs font-semibold text-red-600 hover:text-red-700"
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Offres PulseFlow AI
              </h2>
              <div className="grid grid-cols-1 gap-3 text-sm">
                {[
                  {
                    id: 'starter' as const,
                    name: 'Starter',
                    desc: 'Planification 30+ réseaux, calendrier Postiz et gestion médias.',
                    badge: 'Base',
                  },
                  {
                    id: 'pro' as const,
                    name: 'Pro',
                    desc: 'Agent marketing autonome, planificateur 30 jours, usine vidéo IA + BYOK.',
                    badge: 'Populaire',
                  },
                  {
                    id: 'business' as const,
                    name: 'Business / Agence',
                    desc: 'Mode Full Autopilote, A/B testing, veille tendances et multi-marques.',
                    badge: 'Agence',
                  },
                ].map((plan) => (
                  <div
                    key={plan.name}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        {plan.name}
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {plan.badge}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{plan.desc}</div>
                    </div>
                    <button
                      onClick={() => handleWhopCheckout(plan.id)}
                      className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0 transition"
                    >
                      S’abonner (Whop)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
