const STORAGE_KEY = 'gelisim_paneli_v2';
    const THEME_KEY = 'gelisim_paneli_theme';

    function getTheme() {
      try {
        return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
      } catch (e) {
        return 'dark';
      }
    }

    function applyTheme(theme) {
      const html = document.documentElement;
      const iconWrap = document.getElementById('theme-icon-wrap');
      const label = document.getElementById('theme-label');
      if (theme === 'light') {
        html.classList.remove('dark');
        html.classList.add('light');
        if (iconWrap) iconWrap.innerHTML = '<i data-lucide="moon" class="w-4 h-4"></i>';
        if (label) label.textContent = 'Koyu Tema';
      } else {
        html.classList.remove('light');
        html.classList.add('dark');
        if (iconWrap) iconWrap.innerHTML = '<i data-lucide="sun" class="w-4 h-4"></i>';
        if (label) label.textContent = 'Açık Tema';
      }
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {}
    }
    let activeTab = 'dashboard';
    let questFilter = 'all';
    let questCategoryFilter = 'all';
    let editingGoalId = null;
    let radarChartInstance = null;

    function defaultState() {
      return {
        simDay: 1,
        totalXp: 1120,
        categories: [
          { id: 'cat-zihin', name: 'Zihin', power: 64, peakPower: 68, lastCompletedDay: 1, decayRate: 3.5, streak: 4, completedCount: 9 },
          { id: 'cat-yazilim', name: 'Yazılım', power: 74, peakPower: 76, lastCompletedDay: 1, decayRate: 3.0, streak: 6, completedCount: 14 },
          { id: 'cat-fiziksel', name: 'Fiziksel', power: 46, peakPower: 54, lastCompletedDay: 0, decayRate: 3.5, streak: 2, completedCount: 5 },
          { id: 'cat-disiplin', name: 'Disiplin', power: 58, peakPower: 62, lastCompletedDay: 1, decayRate: 3.5, streak: 5, completedCount: 11 },
          { id: 'cat-yaratici', name: 'Yaratıcılık', power: 42, peakPower: 48, lastCompletedDay: -1, decayRate: 2.5, streak: 1, completedCount: 4 },
          { id: 'cat-iletisim', name: 'İletişim', power: 50, peakPower: 55, lastCompletedDay: 1, decayRate: 2.5, streak: 2, completedCount: 3 },
          { id: 'cat-finans', name: 'Finans', power: 52, peakPower: 56, lastCompletedDay: 0, decayRate: 2.0, streak: 2, completedCount: 4 },
          { id: 'cat-saglik', name: 'Sağlık', power: 54, peakPower: 58, lastCompletedDay: 1, decayRate: 3.0, streak: 3, completedCount: 6 },
          { id: 'cat-kariyer', name: 'Kariyer', power: 60, peakPower: 64, lastCompletedDay: 1, decayRate: 2.5, streak: 3, completedCount: 5 },
          { id: 'cat-sosyal', name: 'Sosyal', power: 48, peakPower: 52, lastCompletedDay: 0, decayRate: 2.0, streak: 1, completedCount: 3 },
          { id: 'cat-hobi', name: 'Hobi', power: 44, peakPower: 50, lastCompletedDay: 0, decayRate: 1.5, streak: 1, completedCount: 2 },
          { id: 'cat-yasam', name: 'Ev & Yaşam', power: 56, peakPower: 60, lastCompletedDay: 1, decayRate: 2.5, streak: 4, completedCount: 7 },
        ],
        goals: [
          { id: 'g-1', title: 'Kitap Okuma', categoryId: 'cat-zihin', frequency: 'daily', unit: 'sayfa', target: 30, progress: 15, totalLogged: 185, powerGain: 5, completedOnDay: null },
          { id: 'g-2', title: 'Kodlama & Proje', categoryId: 'cat-yazilim', frequency: 'daily', unit: 'satır', target: 150, progress: 90, totalLogged: 1240, powerGain: 6, completedOnDay: null },
          { id: 'g-3', title: 'Koşu / Antrenman', categoryId: 'cat-fiziksel', frequency: 'weekly', unit: 'dakika', target: 120, progress: 45, totalLogged: 360, powerGain: 8, completedOnDay: null },
          { id: 'g-4', title: 'Derin Odaklanma', categoryId: 'cat-disiplin', frequency: 'daily', unit: 'dakika', target: 60, progress: 30, totalLogged: 420, powerGain: 5, completedOnDay: null },
          { id: 'g-5', title: 'Not & Fikir Yazısı', categoryId: 'cat-yaratici', frequency: 'weekly', unit: 'dakika', target: 90, progress: 30, totalLogged: 210, powerGain: 7, completedOnDay: null },
        ],
        logs: [
          { id: 'l-1', day: 1, type: 'info', text: 'Panel hazır. 5 kategori ve 5 aktif hedef yüklendi.' },
        ],
      };
    }

    function normalizeState(raw) {
      if (!raw || !Array.isArray(raw.categories) || !Array.isArray(raw.goals)) {
        return defaultState();
      }
      const extraStarters = [
        { id: 'cat-iletisim', name: 'İletişim', power: 50, peakPower: 55, lastCompletedDay: raw.simDay || 1, decayRate: 2.5, streak: 0, completedCount: 0 },
        { id: 'cat-finans', name: 'Finans', power: 52, peakPower: 56, lastCompletedDay: raw.simDay || 1, decayRate: 2.0, streak: 0, completedCount: 0 },
        { id: 'cat-saglik', name: 'Sağlık', power: 54, peakPower: 58, lastCompletedDay: raw.simDay || 1, decayRate: 3.0, streak: 0, completedCount: 0 },
        { id: 'cat-kariyer', name: 'Kariyer', power: 60, peakPower: 64, lastCompletedDay: raw.simDay || 1, decayRate: 2.5, streak: 0, completedCount: 0 },
        { id: 'cat-sosyal', name: 'Sosyal', power: 48, peakPower: 52, lastCompletedDay: raw.simDay || 1, decayRate: 2.0, streak: 0, completedCount: 0 },
        { id: 'cat-hobi', name: 'Hobi', power: 44, peakPower: 50, lastCompletedDay: raw.simDay || 1, decayRate: 1.5, streak: 0, completedCount: 0 },
        { id: 'cat-yasam', name: 'Ev & Yaşam', power: 56, peakPower: 60, lastCompletedDay: raw.simDay || 1, decayRate: 2.5, streak: 0, completedCount: 0 },
      ];
      extraStarters.forEach((extra) => {
        const exists = raw.categories.some((c) => c.name.toLocaleLowerCase('tr-TR') === extra.name.toLocaleLowerCase('tr-TR'));
        if (!exists) raw.categories.push(extra);
      });
      raw.goals = raw.goals.map((g) => ({
        ...g,
        totalLogged: typeof g.totalLogged === 'number' ? g.totalLogged : (g.progress || 0),
      }));
      return raw;
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('solo_leveling_panel_v1');
        if (raw) {
          return normalizeState(JSON.parse(raw));
        }
      } catch (e) {
        console.warn('localStorage okunamadı:', e);
      }
      return defaultState();
    }

    let state = loadState();

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        console.warn('localStorage yazılamadı:', e);
      }
    }

    function uid(prefix) {
      return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function formatNumber(n) {
      return Number(n || 0).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
    }

    function showToast(message) {
      const container = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = 'pointer-events-auto border border-[#2a4369] bg-[#0d1626] text-slate-200 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-all duration-200 translate-y-2 opacity-0';
      el.textContent = message;
      container.appendChild(el);
      requestAnimationFrame(() => {
        el.classList.remove('translate-y-2', 'opacity-0');
      });
      setTimeout(() => {
        el.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => el.remove(), 250);
      }, 2800);
    }

    function addLog(text, type = 'info') {
      state.logs.unshift({ id: uid('log'), day: state.simDay, type, text });
      if (state.logs.length > 80) state.logs.length = 80;
    }

    function getCategory(id) {
      return state.categories.find((c) => c.id === id);
    }

    const CATEGORY_KEYWORDS = {
      'zihin': ['kitap', 'oku', 'okuma', 'ders', 'öğren', 'kurs', 'makale', 'sınav', 'araştır', 'not', 'eğitim', 'pdf', 'video izle', 'tarih', 'felsefe', 'bilim'],
      'yazılım': ['kod', 'yazılım', 'program', 'proje', 'algoritma', 'python', 'javascript', 'js', 'html', 'css', 'react', 'web', 'uygulama', 'api', 'sql', 'git', 'debug', 'veri', 'ai'],
      'fiziksel': ['spor', 'koşu', 'koş', 'yürüyüş', 'yürü', 'gym', 'fitness', 'antrenman', 'şınav', 'mekik', 'ağırlık', 'yüzme', 'bisiklet', 'yoga', 'esneme', 'adım', 'kardiyo', 'hareket'],
      'disiplin': ['odak', 'pomodoro', 'erken', 'rutin', 'plan', 'ajanda', 'temizlik', 'düzen', 'alışkanlık', 'soğuk duş', 'çalışma', 'detoks', 'ekran süresi'],
      'yaratıcılık': ['tasarım', 'çizim', 'çiz', 'yazı', 'yaz', 'müzik', 'gitar', 'piyano', 'şarkı', 'video', 'fotoğraf', 'eskiz', 'fikir', 'sanat', 'blog', 'hikaye', 'kurgu', 'montaj'],
      'iletişim': ['ingilizce', 'dil', 'kelime', 'konuşma', 'konuş', 'sunum', 'toplantı', 'diyalog', 'sosyal', 'diksiyon', 'networking', 'pratik', 'çeviri', 'almanca', 'ispanyolca'],
      'finans': ['bütçe', 'tasarruf', 'yatırım', 'harcama', 'birikim', 'gelir', 'borsa', 'hisse', 'muhasebe', 'fatura', 'para', 'ekonomi', 'kripto', 'borç'],
      'sağlık': ['su', 'beslenme', 'diyet', 'sebze', 'meyve', 'vitamin', 'uyku', 'uyu', 'meditasyon', 'nefes', 'kalori', 'dinlen', 'doktor', 'kahvaltı', 'protein'],
      'kariyer': ['iş', 'cv', 'mülakat', 'terfi', 'portföy', 'linkedin', 'staj', 'başvuru', 'networking', 'kariyer', 'sertifika', 'freelance', 'müşteri', 'sunum hazırla'],
      'sosyal': ['arkadaş', 'aile', 'buluşma', 'buluş', 'etkinlik', 'sohbet', 'gönüllü', 'topluluk', 'ziyaret', 'telefon', 'ara', 'akşam yemeği'],
      'hobi': ['oyun', 'satranç', 'film', 'dizi', 'kamp', 'gezi', 'koleksiyon', 'bahçe', 'yemek pişir', 'bulmaca', 'enstrüman', 'maket', 'hobby', 'hobi'],
      'ev & yaşam': ['ev', 'oda', 'temizlik', 'çamaşır', 'bulaşık', 'alışveriş', 'tamir', 'bakım', 'düzenle', 'arşiv', 'mutfak', 'market', 'düzen'],
    };

    function autoDetectCategory(title) {
      const text = String(title || '').toLocaleLowerCase('tr-TR').trim();
      if (!text || !state.categories.length) return state.categories[0] || null;

      // 1. Direct match against existing category names
      for (const cat of state.categories) {
        const cname = cat.name.toLocaleLowerCase('tr-TR');
        if (text.includes(cname)) return cat;
      }

      // 2. Keyword score match
      let bestCat = null;
      let bestScore = 0;
      for (const cat of state.categories) {
        const cname = cat.name.toLocaleLowerCase('tr-TR');
        const kwList = CATEGORY_KEYWORDS[cname] || [];
        let score = 0;
        for (const kw of kwList) {
          if (text.includes(kw)) {
            score += kw.length >= 5 ? 2 : 1;
          }
        }
        if (score > bestScore) {
          bestScore = score;
          bestCat = cat;
        }
      }
      return bestCat || state.categories[0];
    }

    function getOverallPower() {
      if (!state.categories.length) return 0;
      const sum = state.categories.reduce((acc, c) => acc + c.power, 0);
      return Math.round((sum / state.categories.length) * 10) / 10;
    }

    function getPlayerLevel() {
      return Math.max(1, Math.floor((state.totalXp || 0) / 250) + 1);
    }

    function getXpProgress() {
      const xp = state.totalXp || 0;
      const current = xp % 250;
      return { current, needed: 250, pct: Math.round((current / 250) * 100) };
    }

    function getRank(overall) {
      if (overall >= 90) return { code: 'S', label: 'Çok İleri' };
      if (overall >= 78) return { code: 'A', label: 'İleri' };
      if (overall >= 64) return { code: 'B', label: 'Güçlü' };
      if (overall >= 45) return { code: 'C', label: 'Gelişmekte' };
      if (overall >= 25) return { code: 'D', label: 'Başlangıç' };
      return { code: 'E', label: 'Temel' };
    }

    function getDaysIdle(cat) {
      return Math.max(0, state.simDay - cat.lastCompletedDay);
    }

    function computeArchetype() {
      const cats = [...state.categories];
      if (!cats.length) {
        return {
          name: 'Henüz Belirlenmedi',
          subtitle: 'Kategori verisi bekleniyor',
          description: 'Kişilik profilinin oluşturulabilmesi için en az bir kategori eklemelisin.',
          strengths: [],
          attention: 'Kategori eklenmemiş.',
          advice: 'Kategoriler sekmesinden ilk başlığını oluştur.',
          balanceScore: 0,
          decayingCats: [],
        };
      }

      const sorted = cats.sort((a, b) => b.power - a.power);
      const top = sorted[0];
      const second = sorted[1] || top;
      const weakest = sorted[sorted.length - 1];
      const avg = getOverallPower();
      const variance = cats.reduce((acc, c) => acc + Math.pow(c.power - avg, 2), 0) / cats.length;
      const stdDev = Math.sqrt(variance);
      const balanceScore = Math.max(0, Math.min(100, Math.round(100 - stdDev * 2.1)));
      const decayingCats = cats.filter((c) => getDaysIdle(c) >= 3);

      const t1 = top.name.toLocaleLowerCase('tr-TR');
      const t2 = second.name.toLocaleLowerCase('tr-TR');
      const pair = `${t1} ${t2}`;

      let name = 'Dengeli Gelişimci';
      let subtitle = 'Çok yönlü ve tutarlı ilerleme';
      let description = 'Hedeflerini tek bir alana sıkıştırmadan birden fazla kategoride eşzamanlı ilerletiyorsun. Uzun vadeli alışkanlık kurma eğilimin güçlü.';

      if (avg < 35) {
        name = 'Rutin Oluşturma Aşamasında';
        subtitle = 'Başlangıç ve keşif dönemi';
        description = 'Puanlar henüz başlangıç bandında. Küçük ama her gün tekrar edilen hedeflerle ivme yakaladığında profilin daha net şekillenecek.';
      } else if (balanceScore >= 78 && avg >= 60) {
        name = 'Dengeli Gelişimci';
        subtitle = 'Çok yönlü ve planlı profil';
        description = 'Tüm kategorilerinde yüksek ve birbirine yakın bir düzen koruyorsun. Hem zihinsel hem günlük rutinlerinde istikrarlı bir çizgin var.';
      } else if (pair.includes('zihin') && pair.includes('yazılım')) {
        name = 'Analitik Üretici';
        subtitle = 'Öğrenme ve problem çözme odaklı';
        description = 'Bilgi edinme ve teknik üretim bir arada öne çıkıyor. Karmaşık konuları sistemli biçimde parçalara ayırıp somut çıktı üretmeye yatkınsın.';
      } else if (pair.includes('fizik') && pair.includes('disiplin')) {
        name = 'İstikrarlı Uygulayıcı';
        subtitle = 'Eylem ve süreklilik odaklı';
        description = 'Planları ertelemek yerine uygulamaya geçme eğilimin yüksek. Düzenli hareket ve rutin takibi genel enerjini besliyor.';
      } else if (pair.includes('yarat') && pair.includes('zihin')) {
        name = 'Meraklı Zihin';
        subtitle = 'Araştıran ve fikir üreten profil';
        description = 'Öğrenme merakınla özgün düşünme biçimin birbirini tamamlıyor. Okuduklarını veya gözlemlediklerini yeni fikirlere dönüştürmekte güçlüsün.';
      } else if (pair.includes('yazılım') && pair.includes('yarat')) {
        name = 'Pratik Tasarımcı';
        subtitle = 'Teknik beceri ve yaratıcılık birleşimi';
        description = 'Fikirleri çalışan araçlara veya somut projelere dönüştürmeyi seviyorsun. Üretim sürecinde hem işlevselliğe hem sadeliğe önem veriyorsun.';
      } else if (pair.includes('zihin') || pair.includes('okuma')) {
        name = 'Meraklı Zihin';
        subtitle = 'Öğrenme ve okuma ağırlıklı profil';
        description = 'Zihinsel gelişim ve yeni şeyler keşfetme motivasyonun diğer alanlardan önde. Bu birikimi günlük pratik hedeflerle desteklemek dengeyi artırır.';
      } else if (top.power - weakest.power >= 26) {
        name = `${top.name} Odaklı Profil`;
        subtitle = 'Belirgin uzmanlık eğilimi';
        description = `Gelişimin belirgin biçimde ${top.name} alanında yoğunlaşıyor. Güçlü olduğun tarafı korurken ${weakest.name} tarafına küçük hedefler eklemek overall puanını hızla yükseltir.`;
      }

      const strengths = [
        `Öne çıkan kategori: ${top.name} (${Math.round(top.power)}/100)`,
        second.id !== top.id ? `İkinci güçlü alan: ${second.name} (${Math.round(second.power)}/100)` : `Kategori dengesi: %${balanceScore}`,
        decayingCats.length === 0 ? 'Tüm kategoriler güncel durumda' : `Overall ortalama: ${avg} / 100`,
      ];

      const attention = decayingCats.length > 0
        ? `Pasif kalanlar: ${decayingCats.map((c) => `${c.name} (${getDaysIdle(c)} gün)`).join(', ')}`
        : `En düşük puanlı alan: ${weakest.name} (${Math.round(weakest.power)}/100)`;

      const advice = decayingCats.length > 0
        ? `${decayingCats[0].name} kategorisinde kısa bir hedef tamamlayarak gerilemeyi durdurabilirsin.`
        : `${weakest.name} alanında düzenli ilerlemek overall puanını en hızlı artıracak adımdır.`;

      return { name, subtitle, description, strengths, attention, advice, balanceScore, decayingCats, top, weakest };
    }

    function advanceDays(days) {
      state.simDay += days;

      state.goals.forEach((g) => {
        if (g.frequency === 'daily' || days >= 7) {
          g.completedOnDay = null;
          g.progress = 0;
        }
      });

      let decayedCount = 0;
      let totalLost = 0;
      state.categories.forEach((cat) => {
        const idle = getDaysIdle(cat);
        if (idle >= 2) {
          const loss = Math.round(days * cat.decayRate * 10) / 10;
          const oldPower = cat.power;
          cat.power = Math.max(5, Math.round((cat.power - loss) * 10) / 10);
          const actualLoss = Math.round((oldPower - cat.power) * 10) / 10;
          if (actualLoss > 0) {
            cat.streak = 0;
            decayedCount += 1;
            totalLost += actualLoss;
            addLog(`${cat.name} (${idle} gün pasif): -${actualLoss} puan geriledi.`, 'decay');
          }
        }
      });

      if (decayedCount > 0) {
        showToast(`+${days} gün ilerletildi. ${decayedCount} kategoride toplam -${Math.round(totalLost * 10) / 10} puan gerileme.`);
      } else {
        showToast(`+${days} gün ilerletildi. Günlük hedefler yenilendi.`);
      }
      saveState();
      render();
    }

    function logGoalProgress(goalId, amount) {
      const goal = state.goals.find((g) => g.id === goalId);
      if (!goal) return;
      const numericAmount = Number(amount);
      if (!numericAmount || numericAmount <= 0) return;

      const cat = getCategory(goal.categoryId);
      if (!cat) return;

      const wasCompleted = goal.completedOnDay === state.simDay;
      goal.totalLogged = Math.round(((goal.totalLogged || 0) + numericAmount) * 10) / 10;
      goal.progress = Math.min(goal.target, Math.round(((goal.progress || 0) + numericAmount) * 10) / 10);

      if (!wasCompleted && goal.progress >= goal.target) {
        finalizeGoalCompletion(goal, cat);
      } else {
        addLog(`"${goal.title}": +${formatNumber(numericAmount)} ${goal.unit} eklendi (Toplam: ${formatNumber(goal.totalLogged)} ${goal.unit}).`, 'gain');
        showToast(`+${formatNumber(numericAmount)} ${goal.unit} kaydedildi.`);
        saveState();
        render();
      }
    }

    function completeGoal(goalId) {
      const goal = state.goals.find((g) => g.id === goalId);
      if (!goal || goal.completedOnDay === state.simDay) return;
      const cat = getCategory(goal.categoryId);
      if (!cat) return;

      const remaining = Math.max(0, Math.round((goal.target - (goal.progress || 0)) * 10) / 10);
      goal.totalLogged = Math.round(((goal.totalLogged || 0) + remaining) * 10) / 10;
      goal.progress = goal.target;

      finalizeGoalCompletion(goal, cat);
    }

    function finalizeGoalCompletion(goal, cat) {
      goal.completedOnDay = state.simDay;
      const gain = Number(goal.powerGain) || 5;
      cat.power = Math.min(100, Math.round((cat.power + gain) * 10) / 10);
      if (cat.power > (cat.peakPower || 0)) cat.peakPower = cat.power;
      cat.lastCompletedDay = state.simDay;
      cat.streak = (cat.streak || 0) + 1;
      cat.completedCount = (cat.completedCount || 0) + 1;

      const xpEarned = Math.round(gain * 15);
      state.totalXp = (state.totalXp || 0) + xpEarned;

      addLog(`"${goal.title}" tamamlandı → ${cat.name} +${gain} puan (Toplam: ${formatNumber(goal.totalLogged)} ${goal.unit}).`, 'gain');
      showToast(`${cat.name} +${gain} puan arttı.`);
      saveState();
      render();
    }

    function deleteGoal(goalId) {
      const g = state.goals.find((x) => x.id === goalId);
      state.goals = state.goals.filter((x) => x.id !== goalId);
      if (g) addLog(`Hedef silindi: "${g.title}".`, 'info');
      saveState();
      render();
    }

    function deleteCategory(catId) {
      const cat = getCategory(catId);
      state.categories = state.categories.filter((c) => c.id !== catId);
      state.goals = state.goals.filter((g) => g.categoryId !== catId);
      if (cat) addLog(`Kategori kaldırıldı: ${cat.name}.`, 'info');
      saveState();
      render();
    }

    function renderRadarChart() {
      const canvas = document.getElementById('radar-chart');
      if (!canvas) return;
      if (radarChartInstance) {
        radarChartInstance.destroy();
        radarChartInstance = null;
      }

      const isLight = document.documentElement.classList.contains('light');
      const gridColor = isLight ? '#cbd5e1' : '#1a2940';
      const labelColor = isLight ? '#334155' : '#cbd5e1';
      const tickColor = isLight ? '#64748b' : '#64748b';
      const legendColor = isLight ? '#475569' : '#94a3b8';
      const isEmpty = state.categories.length === 0;

      const labels = isEmpty
        ? ['—', '—', '—', '—', '—', '—']
        : state.categories.map((c) => c.name);
      const currentData = isEmpty
        ? [0, 0, 0, 0, 0, 0]
        : state.categories.map((c) => c.power);
      const peakData = isEmpty
        ? [0, 0, 0, 0, 0, 0]
        : state.categories.map((c) => Math.max(c.peakPower || c.power, c.power));
      const pointColors = isEmpty
        ? []
        : state.categories.map((c) => (getDaysIdle(c) >= 3 ? '#64748b' : (isLight ? '#2563eb' : '#60a5fa')));

      const datasets = isEmpty
        ? [
            {
              label: 'Boş Ağ (Kategori Eklenmedi)',
              data: currentData,
              fill: false,
              borderColor: 'transparent',
              pointRadius: 0,
            },
          ]
        : [
            {
              label: 'Güncel Durum',
              data: currentData,
              fill: true,
              backgroundColor: isLight ? 'rgba(37, 99, 235, 0.16)' : 'rgba(59, 130, 246, 0.22)',
              borderColor: isLight ? '#2563eb' : '#3b82f6',
              borderWidth: 2,
              pointBackgroundColor: pointColors,
              pointBorderColor: isLight ? '#ffffff' : '#0c131f',
              pointBorderWidth: 1.5,
              pointRadius: 4,
              pointHoverRadius: 6,
            },
            {
              label: 'En Yüksek Seviye',
              data: peakData,
              fill: false,
              borderColor: isLight ? '#94a3b8' : '#475569',
              borderWidth: 1.5,
              borderDash: [4, 4],
              pointRadius: 2,
              pointBackgroundColor: isLight ? '#94a3b8' : '#475569',
            },
          ];

      radarChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'radar',
        data: { labels, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 280 },
          scales: {
            r: {
              min: 0,
              max: 100,
              ticks: {
                stepSize: 20,
                color: tickColor,
                backdropColor: 'transparent',
                font: { size: 10 },
              },
              grid: { color: gridColor },
              angleLines: { color: gridColor },
              pointLabels: {
                color: labelColor,
                font: { size: 12, weight: '500', family: 'Inter, sans-serif' },
              },
            },
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: legendColor, boxWidth: 12, font: { size: 11 } },
            },
            tooltip: {
              enabled: !isEmpty,
              backgroundColor: isLight ? '#ffffff' : '#0a101b',
              borderColor: isLight ? '#cbd5e1' : '#253957',
              borderWidth: 1,
              titleColor: isLight ? '#1d4ed8' : '#93c5fd',
              bodyColor: isLight ? '#1e293b' : '#e2e8f0',
              callbacks: {
                afterBody: (items) => {
                  const cat = state.categories[items[0].dataIndex];
                  if (!cat) return '';
                  const idle = getDaysIdle(cat);
                  return idle >= 3 ? `${idle} gündür pasif (gerileme aktif)` : `Son aktivite: ${idle === 0 ? 'Bugün' : idle + ' gün önce'}`;
                },
              },
            },
          },
        },
      });
    }

    function renderDashboard() {
      const overall = getOverallPower();
      const rank = getRank(overall);
      const level = getPlayerLevel();
      const xp = getXpProgress();
      const archetype = computeArchetype();
      const decayingCount = archetype.decayingCats.length;
      const doneToday = state.goals.filter((g) => g.completedOnDay === state.simDay).length;

      return `
        <section class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
          <div class="panel-card rounded-xl p-4">
            <p class="text-xs text-slate-400 mb-1">Overall · Genel Endeks</p>
            <div class="flex items-baseline gap-1.5">
              <span class="text-2xl sm:text-3xl font-semibold text-blue-300">${overall}</span>
              <span class="text-xs text-slate-500">/ 100</span>
            </div>
            <div class="mt-2 h-1.5 rounded-full bg-[#152236] overflow-hidden">
              <div class="h-full bg-blue-500 transition-all duration-300" style="width:${Math.min(100, overall)}%"></div>
            </div>
            <p class="text-[11px] text-slate-400 mt-1.5">${
              state.categories.length === 0 ? 'Veri bekleniyor'
              : overall >= 80 ? 'Yüksek istikrar'
              : overall >= 60 ? 'Dengeli yükseliş'
              : overall >= 40 ? 'İstikrarlı ilerleme'
              : 'Yeniden odaklan'
            }</p>
          </div>

          <div class="panel-card rounded-xl p-4">
            <p class="text-xs text-slate-400 mb-1">Seviye</p>
            <div class="flex items-center justify-between gap-2">
              <span class="text-2xl sm:text-3xl font-semibold text-slate-100">${level}</span>
              <span class="px-2 py-0.5 rounded text-[11px] font-medium bg-[#111e33] border border-[#243b5e] text-blue-300">${rank.code} · ${rank.label}</span>
            </div>
            <p class="text-xs text-slate-500 mt-2">${xp.current} / ${xp.needed} XP</p>
          </div>

          <div class="panel-card rounded-xl p-4">
            <p class="text-xs text-slate-400 mb-1">Bugünkü Görevler</p>
            <div class="flex items-baseline gap-1.5">
              <span class="text-2xl sm:text-3xl font-semibold text-slate-100">${doneToday}</span>
              <span class="text-xs text-slate-500">/ ${state.goals.length} tamam</span>
            </div>
            <p class="text-xs text-slate-500 mt-2">${state.categories.length} aktif kategori</p>
          </div>

          <div class="panel-card rounded-xl p-4">
            <p class="text-xs text-slate-400 mb-1">Pasif Kategoriler</p>
            <div class="flex items-baseline gap-1.5">
              <span class="text-2xl sm:text-3xl font-semibold ${decayingCount > 0 ? 'text-slate-200' : 'text-blue-300'}">${decayingCount}</span>
              <span class="text-xs text-slate-500">gerileyen</span>
            </div>
            <p class="text-xs text-slate-500 mt-2 truncate">
              ${decayingCount > 0 ? archetype.decayingCats.map((c) => c.name).join(', ') : 'Gerileme yok'}
            </p>
          </div>
        </section>

        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
          <!-- Radar Chart -->
          <div class="panel-card rounded-xl p-4 sm:p-5 lg:col-span-7 flex flex-col">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 class="text-sm sm:text-base font-semibold text-slate-100">Kategori Radar Grafiği</h2>
                <p class="text-xs text-slate-400">Her yeni kategori grafiğe bir köşe ekler. Pasif kalan alanlar zamanla geriler.</p>
              </div>
              <button id="btn-dash-add-cat" class="btn-secondary px-2.5 py-1.5 rounded-lg text-xs font-medium shrink-0">+ Köşe Ekle</button>
            </div>
            <div class="relative h-72 sm:h-80 w-full mt-auto">
              <canvas id="radar-chart"></canvas>
            </div>
          </div>

          <!-- Realistic Personality Analysis -->
          <div class="panel-card rounded-xl p-4 sm:p-5 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-3">
                <span class="text-xs font-medium text-slate-400">Kişilik Analizi</span>
                <span class="text-[11px] px-2 py-0.5 rounded bg-[#111e33] border border-[#223759] text-blue-300">Denge %${archetype.balanceScore}</span>
              </div>
              <h3 class="text-xl sm:text-2xl font-semibold text-slate-100 mb-1">${escapeHtml(archetype.name)}</h3>
              <p class="text-xs font-medium text-blue-400 mb-3">${escapeHtml(archetype.subtitle)}</p>
              <p class="archetype-desc text-sm leading-relaxed mb-4 rounded-lg bg-[#080d16] border border-[#223450] px-3.5 py-3" style="color:#e2e8f0;opacity:1;">${escapeHtml(archetype.description)}</p>

              <div class="space-y-2 mb-4">
                ${archetype.strengths.map((s) => `
                  <div class="flex items-start gap-2 text-xs text-slate-300 bg-[#080d16] border border-[#19263b] rounded-lg px-3 py-2">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5"></i>
                    <span>${escapeHtml(s)}</span>
                  </div>
                `).join('')}
                <div class="flex items-start gap-2 text-xs text-slate-300 bg-[#080d16] border border-[#263854] rounded-lg px-3 py-2">
                  <i data-lucide="info" class="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5"></i>
                  <span>${escapeHtml(archetype.attention)}</span>
                </div>
              </div>
            </div>

            <div class="rounded-lg bg-[#0f1a2b] border border-[#213554] px-3.5 py-2.5 text-xs text-slate-300">
              <strong class="text-blue-300 font-medium">Öneri:</strong> ${escapeHtml(archetype.advice)}
            </div>
          </div>
        </section>

        <!-- Cumulative Total Progress + Quick Tasks -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="panel-card rounded-xl p-4 sm:p-5 lg:col-span-5">
            <div class="flex items-center justify-between mb-3.5">
              <h3 class="text-sm font-semibold text-slate-100">Toplam İlerleme</h3>
              <span class="text-[11px] text-slate-500">Tüm zamanlar</span>
            </div>
            <div class="space-y-2.5">
              ${state.goals.map((g) => {
                const cat = getCategory(g.categoryId);
                return `
                  <div class="flex items-center justify-between gap-3 rounded-lg bg-[#080d16] border border-[#18253a] px-3 py-2.5">
                    <div class="min-w-0">
                      <p class="text-xs font-medium text-slate-200 truncate">${escapeHtml(g.title)}</p>
                      <p class="text-[11px] text-slate-500">${cat ? escapeHtml(cat.name) : 'Genel'}</p>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="text-sm font-semibold text-blue-300">${formatNumber(g.totalLogged)}</span>
                      <span class="text-[11px] text-slate-400 ml-1">${escapeHtml(g.unit)}</span>
                    </div>
                  </div>
                `;
              }).join('') || '<p class="text-xs text-slate-500">Henüz hedef eklenmedi.</p>'}
            </div>
          </div>

          <div class="panel-card rounded-xl p-4 sm:p-5 lg:col-span-7">
            <div class="flex items-center justify-between mb-3.5">
              <h3 class="text-sm font-semibold text-slate-100">Hızlı Güncelleme</h3>
              <button data-goto-tab="quests" class="text-xs text-blue-400 hover:text-blue-300">Tüm Görevler →</button>
            </div>
            <div class="space-y-2.5">
              ${state.goals.slice(0, 4).map((g) => renderGoalRow(g, true)).join('') || '<p class="text-xs text-slate-500">Henüz hedef eklenmedi.</p>'}
            </div>
          </div>
        </section>
      `;
    }

    function renderGoalRow(g, compact = false) {
      const cat = getCategory(g.categoryId) || { name: 'Genel' };
      const done = g.completedOnDay === state.simDay;
      const pct = Math.min(100, Math.round(((g.progress || 0) / g.target) * 100));
      const step = Math.max(1, Math.round(g.target / 4));

      return `
        <div class="rounded-lg border ${done ? 'border-[#254470] bg-[#0e192a]' : 'border-[#1a2940] bg-[#080d16]'} p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 flex-wrap mb-1">
              <span class="text-sm font-medium ${done ? 'text-blue-200' : 'text-slate-100'} truncate">${escapeHtml(g.title)}</span>
              <span class="text-[10px] px-2 py-0.5 rounded bg-[#111e33] border border-[#223759] text-blue-300">${escapeHtml(cat.name)}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded bg-[#101827] text-slate-400">${g.frequency === 'daily' ? 'Günlük' : 'Haftalık'}</span>
            </div>
            <div class="flex items-center gap-3 flex-wrap text-xs text-slate-400">
              <span>Dönem: <strong class="text-slate-200 font-medium">${formatNumber(g.progress)} / ${formatNumber(g.target)}</strong> ${escapeHtml(g.unit)}</span>
              <span class="text-blue-300">Toplam: ${formatNumber(g.totalLogged)} ${escapeHtml(g.unit)}</span>
            </div>
            <div class="mt-2 h-1.5 rounded-full bg-[#152236] overflow-hidden">
              <div class="h-full bg-blue-500 transition-all duration-300" style="width:${pct}%"></div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0 flex-wrap">
            ${!compact ? `
              <div class="flex items-center gap-1">
                <input type="number" min="1" step="any" data-custom-input="${g.id}" placeholder="Miktar" class="w-24 rounded-md bg-[#0c131f] border border-[#223450] px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500" />
                <span class="text-[11px] text-slate-400 px-0.5 whitespace-nowrap">${escapeHtml(g.unit)}</span>
                <button data-custom-add="${g.id}" class="btn-secondary px-2.5 py-1 rounded-md text-xs font-medium">Ekle</button>
              </div>
            ` : `
              <button data-progress-goal="${g.id}" data-step="${step}" class="btn-secondary px-2.5 py-1.5 rounded-lg text-[11px] font-medium">+${step} ${escapeHtml(g.unit)}</button>
            `}
            ${!done ? `
              <button data-complete-goal="${g.id}" class="btn-primary px-3 py-1.5 rounded-lg text-[11px] font-medium">Tamamla</button>
            ` : `
              <span class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[#132542] border border-[#2a4a7c] text-blue-200 flex items-center gap-1">
                <i data-lucide="check" class="w-3.5 h-3.5"></i> Tamam
              </span>
            `}
            ${!compact ? `
              <button data-edit-goal="${g.id}" class="p-1.5 rounded-lg hover:bg-[#1a2942] text-slate-400 hover:text-blue-300 transition" title="Hedefi veya birimi düzenle">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              <button data-delete-goal="${g.id}" class="p-1.5 rounded-lg hover:bg-[#1a2942] text-slate-500 hover:text-slate-200 transition" title="Hedefi sil">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }

    function renderQuests() {
      const filtered = state.goals.filter((g) => {
        const freqOk = questFilter === 'all' || g.frequency === questFilter;
        const catOk = questCategoryFilter === 'all' || g.categoryId === questCategoryFilter;
        return freqOk && catOk;
      });

      return `
        <div class="space-y-5">
          <div class="panel-card rounded-xl p-4 sm:p-5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 class="text-base font-semibold text-slate-100">Görevler & Toplam Takip</h2>
                <p class="text-xs text-slate-400">Her göreve özel miktar girebilirsin. Eklediğin tüm miktarlar toplam sayacında birikir.</p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <select id="filter-quest-freq" class="rounded-lg bg-[#080d16] border border-[#1f304a] px-2.5 py-1.5 text-xs text-slate-200">
                  <option value="all" ${questFilter === 'all' ? 'selected' : ''}>Tüm Sıklıklar</option>
                  <option value="daily" ${questFilter === 'daily' ? 'selected' : ''}>Günlük</option>
                  <option value="weekly" ${questFilter === 'weekly' ? 'selected' : ''}>Haftalık</option>
                </select>
                <select id="filter-quest-cat" class="rounded-lg bg-[#080d16] border border-[#1f304a] px-2.5 py-1.5 text-xs text-slate-200">
                  <option value="all">Tüm Kategoriler</option>
                  ${state.categories.map((c) => `<option value="${c.id}" ${questCategoryFilter === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                </select>
                <button id="btn-quests-add-goal" class="btn-primary px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i> Yeni Görev
                </button>
              </div>
            </div>

            <div class="space-y-3">
              ${filtered.map((g) => renderGoalRow(g, false)).join('') || `
                <div class="text-center py-10 border border-dashed border-[#223450] rounded-xl">
                  <p class="text-sm text-slate-400 mb-3">Bu filtreye uygun hedef bulunamadı.</p>
                  <button id="btn-empty-add-goal" class="btn-primary px-4 py-2 rounded-lg text-xs font-medium">+ Yeni Hedef Ekle</button>
                </div>
              `}
            </div>
          </div>

          ${renderCategories()}
        </div>
      `;
    }

    function renderCategories() {
      return `
        <div class="panel-card rounded-xl p-4 sm:p-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 class="text-base font-semibold text-slate-100">Kategoriler & Radar Köşeleri</h2>
              <p class="text-xs text-slate-400">Buraya eklediğin her yeni kategori radar grafiğine yeni bir köşe olarak eklenir.</p>
            </div>
            <button id="btn-open-cat-modal" class="btn-primary px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 shrink-0">
              <i data-lucide="plus" class="w-4 h-4"></i>
              Yeni Köşe Ekle
            </button>
          </div>

          ${state.categories.length === 0 ? `
            <div class="text-center py-12 border border-dashed border-[#223450] rounded-xl">
              <p class="text-sm text-slate-300 font-medium mb-1">Henüz kategori eklenmedi</p>
              <p class="text-xs text-slate-500 mb-4">Genel Bakış ekranındaki örümcek ağı şimdilik boş şablon olarak görünüyor.</p>
              <button id="btn-empty-add-cat" class="btn-primary px-4 py-2 rounded-lg text-xs font-medium">+ İlk Kategoriyi Ekle</button>
            </div>
          ` : `
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${state.categories.map((cat) => {
              const idle = getDaysIdle(cat);
              const isDecaying = idle >= 3;
              const goalCount = state.goals.filter((g) => g.categoryId === cat.id).length;
              return `
                <div class="rounded-xl border ${isDecaying ? 'border-[#2e405c] bg-[#0a101b]' : 'border-[#1a2940] bg-[#080d16]'} p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div class="flex items-start justify-between gap-2 mb-2">
                      <h3 class="font-semibold text-slate-100 text-sm">${escapeHtml(cat.name)}</h3>
                      <button data-delete-cat="${cat.id}" class="p-1 rounded hover:bg-[#1a2942] text-slate-500 hover:text-slate-200 transition" title="Kategoriyi sil">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                      </button>
                    </div>
                    <div class="flex items-baseline gap-1.5 mb-2">
                      <span class="text-2xl font-semibold ${isDecaying ? 'text-slate-300' : 'text-blue-300'}">${Math.round(cat.power)}</span>
                      <span class="text-xs text-slate-500">/ 100 · Zirve ${Math.round(cat.peakPower || cat.power)}</span>
                    </div>
                    <div class="h-1.5 rounded-full bg-[#152236] overflow-hidden mb-3">
                      <div class="h-full rounded-full ${isDecaying ? 'bg-slate-500' : 'bg-blue-500'}" style="width:${cat.power}%"></div>
                    </div>
                    <div class="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                      <div class="rounded bg-[#0c131f] px-2.5 py-1.5 border border-[#19263b]">
                        <span class="text-slate-500 block">Günlük Gerileme</span>
                        <span class="font-medium text-slate-200">-${cat.decayRate} puan</span>
                      </div>
                      <div class="rounded bg-[#0c131f] px-2.5 py-1.5 border border-[#19263b]">
                        <span class="text-slate-500 block">Son Aktivite</span>
                        <span class="font-medium ${isDecaying ? 'text-slate-400' : 'text-blue-300'}">${idle === 0 ? 'Bugün' : idle + ' gün önce'}</span>
                      </div>
                    </div>
                  </div>
                  <div class="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-[#18253a]">
                    <span>${goalCount} bağlı hedef</span>
                    <span>Seri: <strong class="text-slate-300">${cat.streak || 0}</strong></span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          `}
        </div>
      `;
    }

    function renderArchetypeView() {
      const archetype = computeArchetype();
      const overall = getOverallPower();
      const rank = getRank(overall);

      return `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="panel-card rounded-xl p-5 sm:p-6 lg:col-span-7">
            <div class="flex items-center gap-2 mb-2">
              <span class="text-xs font-medium text-slate-400">Kişilik Profili</span>
              <span class="px-2 py-0.5 rounded text-[11px] font-medium bg-[#111e33] border border-[#243b5e] text-blue-300">${rank.code} · ${rank.label}</span>
            </div>
            <h2 class="text-2xl sm:text-3xl font-semibold text-slate-100 mb-1">${escapeHtml(archetype.name)}</h2>
            <p class="text-sm font-medium text-blue-400 mb-4">${escapeHtml(archetype.subtitle)}</p>
            <p class="archetype-desc text-sm sm:text-base leading-relaxed mb-6 rounded-lg bg-[#080d16] border border-[#223450] px-4 py-3.5" style="color:#e2e8f0;opacity:1;">${escapeHtml(archetype.description)}</p>

            <h3 class="text-xs font-medium text-slate-400 mb-2.5">Değerlendirme</h3>
            <div class="space-y-2 mb-5">
              ${archetype.strengths.map((s) => `
                <div class="flex items-center gap-2.5 text-sm text-slate-200 bg-[#080d16] border border-[#19263b] rounded-lg px-3.5 py-2.5">
                  <i data-lucide="check" class="w-4 h-4 text-blue-400 shrink-0"></i>
                  <span>${escapeHtml(s)}</span>
                </div>
              `).join('')}
              <div class="flex items-center gap-2.5 text-sm text-slate-300 bg-[#080d16] border border-[#263854] rounded-lg px-3.5 py-2.5">
                <i data-lucide="info" class="w-4 h-4 text-slate-400 shrink-0"></i>
                <span>${escapeHtml(archetype.attention)}</span>
              </div>
            </div>

            <div class="rounded-lg bg-[#0f1a2b] border border-[#213554] p-4">
              <p class="text-xs font-medium text-blue-300 mb-1">Odak Önerisi</p>
              <p class="text-sm text-slate-200">${escapeHtml(archetype.advice)}</p>
            </div>
          </div>

          <div class="panel-card rounded-xl p-5 sm:p-6 lg:col-span-5">
            <h3 class="text-sm font-semibold text-slate-100 mb-4">Ölçüm Özeti</h3>
            <div class="space-y-4">
              <div class="rounded-lg bg-[#080d16] border border-[#19263b] p-3.5">
                <div class="flex justify-between text-xs mb-1.5">
                  <span class="text-slate-400">Overall Ortalama</span>
                  <span class="text-blue-300 font-semibold">${overall} / 100</span>
                </div>
                <div class="h-2 rounded-full bg-[#152236] overflow-hidden">
                  <div class="h-full bg-blue-500" style="width:${overall}%"></div>
                </div>
              </div>

              <div class="rounded-lg bg-[#080d16] border border-[#19263b] p-3.5">
                <div class="flex justify-between text-xs mb-1.5">
                  <span class="text-slate-400">Kategori Dengesi</span>
                  <span class="text-blue-300 font-semibold">%${archetype.balanceScore}</span>
                </div>
                <div class="h-2 rounded-full bg-[#152236] overflow-hidden">
                  <div class="h-full bg-blue-400" style="width:${archetype.balanceScore}%"></div>
                </div>
              </div>

              <div class="rounded-lg bg-[#080d16] border border-[#19263b] p-3.5">
                <span class="text-xs font-medium text-slate-300 block mb-2">Profil Nasıl Hesaplanır?</span>
                <ul class="text-xs text-slate-400 space-y-1.5 list-disc list-inside leading-relaxed">
                  <li>En yüksek puanlı iki kategorinin bileşimi kişilik profilini belirler.</li>
                  <li>Kategoriler birbirine yakın ve 60+ ortalamadaysa <strong class="text-slate-200">Dengeli Gelişimci</strong> atanır.</li>
                  <li>Pasif kalan kategoriler dikkat noktası olarak öne çıkar.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function renderLogView() {
      return `
        <div class="panel-card rounded-xl p-4 sm:p-5">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 class="text-base font-semibold text-slate-100">Günlük & Veri Yedekleme</h2>
              <p class="text-xs text-slate-400">Verilerin tarayıcında saklanır. İstersen JSON olarak yedekleyip geri yükleyebilirsin.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button id="btn-export-json" class="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5">
                <i data-lucide="download" class="w-3.5 h-3.5"></i> Dışa Aktar
              </button>
              <button id="btn-import-json" class="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5">
                <i data-lucide="upload" class="w-3.5 h-3.5"></i> İçe Aktar
              </button>
              <button id="btn-reset-demo" class="btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Sıfırla
              </button>
            </div>
          </div>

          <div class="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            ${state.logs.map((l) => `
              <div class="border border-[#18253a] bg-[#080d16] rounded-lg px-3.5 py-2.5 text-xs flex items-start gap-3 ${l.type === 'decay' ? 'text-slate-400' : 'text-slate-200'}">
                <span class="text-[11px] font-medium text-blue-400/90 shrink-0">Gün ${l.day}</span>
                <span>${escapeHtml(l.text)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    function syncCustomUnitVisibility() {
      const unitVal = document.getElementById('goal-unit').value;
      const wrap = document.getElementById('goal-custom-unit-wrap');
      if (unitVal === '__custom__') {
        wrap.classList.remove('hidden');
      } else {
        wrap.classList.add('hidden');
      }
    }

    function openGoalModal(goalId = null) {
      editingGoalId = goalId;
      const select = document.getElementById('goal-category');
      select.innerHTML = `<option value="__auto__">Otomatik (başlığa göre)</option>` +
        state.categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
      const autoHint = document.getElementById('goal-auto-hint');
      if (autoHint) autoHint.classList.add('hidden');

      const titleEl = document.getElementById('goal-modal-title');
      const unitSelect = document.getElementById('goal-unit');
      const customInput = document.getElementById('goal-custom-unit');
      const presetUnits = ['sayfa', 'dakika', 'satır', 'saat', 'tekrar', 'km', 'adet'];

      if (goalId) {
        const g = state.goals.find((x) => x.id === goalId);
        if (g) {
          titleEl.textContent = 'Hedefi Düzenle';
          document.getElementById('goal-title').value = g.title;
          document.getElementById('goal-category').value = g.categoryId;
          document.getElementById('goal-frequency').value = g.frequency;
          document.getElementById('goal-target').value = g.target;
          document.getElementById('goal-initial-total').value = g.totalLogged || 0;
          document.getElementById('goal-power-gain').value = g.powerGain;
          if (presetUnits.includes(g.unit)) {
            unitSelect.value = g.unit;
            customInput.value = '';
          } else {
            unitSelect.value = '__custom__';
            customInput.value = g.unit;
          }
        }
      } else {
        titleEl.textContent = 'Yeni Hedef Ekle';
        document.getElementById('goal-form').reset();
        document.getElementById('goal-target').value = '30';
        document.getElementById('goal-initial-total').value = '0';
        document.getElementById('goal-power-gain').value = '5';
        unitSelect.value = 'sayfa';
        customInput.value = '';
        select.value = '__auto__';
      }

      syncCustomUnitVisibility();
      const modal = document.getElementById('goal-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeGoalModal() {
      editingGoalId = null;
      const modal = document.getElementById('goal-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function openCatModal() {
      const modal = document.getElementById('cat-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeCatModal() {
      const modal = document.getElementById('cat-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function render() {
      const overall = getOverallPower();
      const rank = getRank(overall);
      document.getElementById('header-rank-pill').textContent = `${rank.code} · ${rank.label}`;
      document.getElementById('sim-day-label').textContent = `Gün ${state.simDay}`;

      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === activeTab);
      });

      const container = document.getElementById('view-container');
      if (activeTab === 'dashboard') {
        container.innerHTML = renderDashboard();
        renderRadarChart();
      } else if (activeTab === 'quests') {
        container.innerHTML = renderQuests();
      } else if (activeTab === 'categories') {
        activeTab = 'quests';
        container.innerHTML = renderQuests();
      } else if (activeTab === 'archetype') {
        container.innerHTML = renderArchetypeView();
      } else if (activeTab === 'log') {
        container.innerHTML = renderLogView();
      }

      bindDynamicEvents();
      if (window.lucide) lucide.createIcons();
    }

    function bindDynamicEvents() {
      document.querySelectorAll('[data-complete-goal]').forEach((btn) => {
        btn.addEventListener('click', () => completeGoal(btn.dataset.completeGoal));
      });
      document.querySelectorAll('[data-progress-goal]').forEach((btn) => {
        btn.addEventListener('click', () => logGoalProgress(btn.dataset.progressGoal, Number(btn.dataset.step)));
      });
      document.querySelectorAll('[data-custom-add]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.customAdd;
          const input = document.querySelector(`[data-custom-input="${id}"]`);
          const val = input ? Number(input.value) : 0;
          if (!val || val <= 0) {
            showToast('Lütfen geçerli bir miktar gir.');
            return;
          }
          logGoalProgress(id, val);
        });
      });
      document.querySelectorAll('[data-edit-goal]').forEach((btn) => {
        btn.addEventListener('click', () => openGoalModal(btn.dataset.editGoal));
      });
      document.querySelectorAll('[data-delete-goal]').forEach((btn) => {
        btn.addEventListener('click', () => deleteGoal(btn.dataset.deleteGoal));
      });
      document.querySelectorAll('[data-delete-cat]').forEach((btn) => {
        btn.addEventListener('click', () => deleteCategory(btn.dataset.deleteCat));
      });
      document.querySelectorAll('[data-goto-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.gotoTab;
          render();
        });
      });

      const dashAddCat = document.getElementById('btn-dash-add-cat');
      if (dashAddCat) dashAddCat.addEventListener('click', openCatModal);

      const openCatBtn = document.getElementById('btn-open-cat-modal');
      if (openCatBtn) openCatBtn.addEventListener('click', openCatModal);

      const emptyAddCat = document.getElementById('btn-empty-add-cat');
      if (emptyAddCat) emptyAddCat.addEventListener('click', openCatModal);

      const questsAddGoal = document.getElementById('btn-quests-add-goal');
      if (questsAddGoal) questsAddGoal.addEventListener('click', () => openGoalModal(null));

      const emptyAddGoal = document.getElementById('btn-empty-add-goal');
      if (emptyAddGoal) emptyAddGoal.addEventListener('click', () => openGoalModal(null));

      const freqFilter = document.getElementById('filter-quest-freq');
      if (freqFilter) freqFilter.addEventListener('change', (e) => { questFilter = e.target.value; render(); });

      const catFilter = document.getElementById('filter-quest-cat');
      if (catFilter) catFilter.addEventListener('change', (e) => { questCategoryFilter = e.target.value; render(); });

      const exportBtn = document.getElementById('btn-export-json');
      if (exportBtn) {
        exportBtn.addEventListener('click', () => {
          const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `gelisim-paneli-gun-${state.simDay}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('Yedek dosyası indirildi.');
        });
      }

      const importBtn = document.getElementById('btn-import-json');
      if (importBtn) {
        importBtn.addEventListener('click', () => document.getElementById('import-file-input').click());
      }

      const resetBtn = document.getElementById('btn-reset-demo');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state = defaultState();
          saveState();
          showToast('Veriler başlangıç durumuna sıfırlandı.');
          render();
        });
      }
    }

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });

    document.getElementById('btn-skip-1').addEventListener('click', () => advanceDays(1));
    document.getElementById('btn-skip-5').addEventListener('click', () => advanceDays(5));
    document.getElementById('btn-skip-10').addEventListener('click', () => advanceDays(10));

    document.getElementById('btn-open-goal-modal').addEventListener('click', () => openGoalModal(null));
    document.getElementById('goal-unit').addEventListener('change', syncCustomUnitVisibility);
    document.getElementById('goal-title').addEventListener('input', (e) => {
      const hint = document.getElementById('goal-auto-hint');
      const select = document.getElementById('goal-category');
      if (!hint || !select) return;
      const val = e.target.value.trim();
      if (!val || select.value !== '__auto__') {
        hint.classList.add('hidden');
        return;
      }
      const matched = autoDetectCategory(val);
      if (matched) {
        hint.textContent = `Otomatik eşleşen kategori: ${matched.name}`;
        hint.classList.remove('hidden');
      } else {
        hint.classList.add('hidden');
      }
    });
    document.getElementById('goal-category').addEventListener('change', (e) => {
      const hint = document.getElementById('goal-auto-hint');
      if (!hint) return;
      if (e.target.value !== '__auto__') {
        hint.classList.add('hidden');
      } else {
        const val = document.getElementById('goal-title').value.trim();
        const matched = val ? autoDetectCategory(val) : null;
        if (matched) {
          hint.textContent = `Otomatik eşleşen kategori: ${matched.name}`;
          hint.classList.remove('hidden');
        }
      }
    });
    document.getElementById('btn-close-goal-modal').addEventListener('click', closeGoalModal);
    document.getElementById('btn-cancel-goal').addEventListener('click', closeGoalModal);

    document.getElementById('btn-close-cat-modal').addEventListener('click', closeCatModal);
    document.getElementById('btn-cancel-cat').addEventListener('click', closeCatModal);

    document.getElementById('goal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('goal-title').value.trim();
      if (!title) {
        showToast('Lütfen bir hedef adı gir.');
        return;
      }
      const rawCategoryId = document.getElementById('goal-category').value;
      let detectedCat = rawCategoryId === '__auto__' ? autoDetectCategory(title) : getCategory(rawCategoryId);
      if (!detectedCat) {
        const lowerTitle = title.toLocaleLowerCase('tr-TR');
        let fallbackName = 'Genel';
        for (const [k, kws] of Object.entries(CATEGORY_KEYWORDS)) {
          if (kws.some((kw) => lowerTitle.includes(kw))) {
            fallbackName = k.charAt(0).toLocaleUpperCase('tr-TR') + k.slice(1);
            break;
          }
        }
        detectedCat = {
          id: uid('cat'),
          name: fallbackName,
          power: 35,
          peakPower: 35,
          lastCompletedDay: state.simDay,
          decayRate: 3.0,
          streak: 0,
          completedCount: 0,
        };
        state.categories.push(detectedCat);
        addLog(`Yeni kategori otomatik oluşturuldu: ${detectedCat.name}.`, 'info');
      }
      const categoryId = detectedCat.id;
      const frequency = document.getElementById('goal-frequency').value;
      const target = Math.max(1, Number(document.getElementById('goal-target').value) || 1);
      const rawUnit = document.getElementById('goal-unit').value;
      const customUnit = document.getElementById('goal-custom-unit').value.trim();
      const unit = rawUnit === '__custom__' ? (customUnit || 'adet') : rawUnit;
      const initialTotal = Math.max(0, Number(document.getElementById('goal-initial-total').value) || 0);
      const powerGain = Math.max(1, Number(document.getElementById('goal-power-gain').value) || 5);

      if (editingGoalId) {
        const g = state.goals.find((x) => x.id === editingGoalId);
        if (g) {
          g.title = title;
          g.categoryId = categoryId;
          g.frequency = frequency;
          g.target = target;
          g.unit = unit;
          g.totalLogged = initialTotal;
          g.powerGain = powerGain;
          addLog(`Hedef güncellendi: "${title}" (${target} ${unit}).`, 'info');
          showToast(`Hedef güncellendi: ${title}`);
        }
      } else {
        state.goals.unshift({
          id: uid('goal'),
          title,
          categoryId,
          frequency,
          unit,
          target,
          progress: 0,
          totalLogged: initialTotal,
          powerGain,
          completedOnDay: null,
        });
        const cat = getCategory(categoryId);
        addLog(`Yeni hedef eklendi: "${title}" (${cat ? cat.name : 'Genel'}, hedef ${target} ${unit}, başlangıç toplamı ${initialTotal} ${unit}).`, 'info');
        showToast(`Yeni hedef eklendi: ${title}`);
      }

      e.target.reset();
      document.getElementById('goal-initial-total').value = '0';
      document.getElementById('goal-target').value = '30';
      document.getElementById('goal-power-gain').value = '5';
      closeGoalModal();
      saveState();
      render();
    });

    document.getElementById('cat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cat-name').value.trim();
      const power = Math.min(100, Math.max(5, Number(document.getElementById('cat-power').value) || 35));
      const decayRate = Number(document.getElementById('cat-decay').value) || 3.5;
      if (!name) return;

      state.categories.push({
        id: uid('cat'),
        name,
        power,
        peakPower: power,
        lastCompletedDay: state.simDay,
        decayRate,
        streak: 0,
        completedCount: 0,
      });
      addLog(`Yeni kategori eklendi: ${name} (${power}/100).`, 'gain');
      showToast(`Yeni kategori eklendi: ${name}`);
      e.target.reset();
      document.getElementById('cat-power').value = '35';
      closeCatModal();
      saveState();
      render();
    });

    document.getElementById('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = normalizeState(JSON.parse(reader.result));
          state = imported;
          saveState();
          showToast('Yedek dosyası yüklendi.');
          render();
        } catch (err) {
          showToast('JSON dosyası okunamadı.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.classList.contains('light') ? 'dark' : 'light';
      applyTheme(next);
      render();
    });

    applyTheme(getTheme());
    render();