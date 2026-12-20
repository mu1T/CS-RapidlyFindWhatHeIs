    

    function spsPlatformShellAttrs(modal, platform) {
        if (!modal) return;
        const p = platform === '5e' ? '5e' : 'pw';
        modal.setAttribute('data-platform', p);
        const panel = modal.querySelector ? modal.querySelector('.sps-pw-panel') : null;
        if (panel) {
            panel.setAttribute('data-platform', p);
            panel.classList.add('sps-vp-shell');
        }
    }

    function spsMetricToneClass(kind, val) {
        const n = Number(val);
        if (!Number.isFinite(n)) return '';
        if (kind === 'rating') return n >= 1.2 ? 'sps-vp-val-hi' : (n >= 1.0 ? 'sps-vp-val-mid' : (n > 0 && n < 0.85 ? 'sps-vp-val-lo' : ''));
        if (kind === 'adr') return n >= 85 ? 'sps-vp-val-hi' : (n >= 75 ? 'sps-vp-val-mid' : '');
        if (kind === 'diff') return n > 0 ? 'sps-val-hi' : (n < 0 ? 'sps-val-low' : '');
        return '';
    }

    function spsUpdatePlatformHeroScore(heroEl, cfg) {
        const c = cfg || {};
        const tags = Array.isArray(c.rankTags) ? c.rankTags.filter(Boolean) : (c.rankText ? [c.rankText] : []);
        const html = (c.scoreText || c.peakText || tags.length)
            ? `<div class="sps-vp-hero-right">
                ${c.scoreText && c.scoreLabel ? `<div class="sps-vp-hero-label">${esc(c.scoreLabel)}</div>` : ''}
                ${(c.scoreText || tags.length) ? `<div class="sps-vp-hero-score-row">${c.scoreText ? `<span class="sps-vp-hero-elo">${esc(c.scoreText)}</span>` : ''}${tags.map((t) => `<span class="sps-vp-tag sps-vp-hero-rank">${esc(t)}</span>`).join('')}</div>` : ''}
                ${c.peakText ? `<div class="sps-vp-tag gold">${esc(c.peakText)}</div>` : ''}
            </div>`
            : '';
        if (heroEl) {
            const oldRight = heroEl.querySelector('.sps-vp-hero-right');
            if (oldRight) oldRight.remove();
            if (html) heroEl.insertAdjacentHTML('beforeend', html);
        }
        return html;
    }

    function spsRenderPlatformHeroHtml(cfg) {
        const scoreBlock = spsUpdatePlatformHeroScore(null, cfg);
        return `<div class="sps-panel-hero sps-pw-player sps-vp-hero">
                <div class="sps-panel-hero-user">
                    ${cfg.avatarUrl ? `<img class="sps-panel-hero-ava sps-pw-avatar" src="${cfg.avatarUrl}" alt="" referrerpolicy="no-referrer">` : ''}
                    <div class="sps-panel-hero-meta sps-pw-player-info">
                        <div class="sps-panel-hero-name sps-pw-player-name">${cfg.nameHtml}${cfg.banBadgeHtml || ''}</div>
                        <div class="sps-panel-hero-sub">${cfg.subHtml}</div>
                    </div>
                </div>
                ${scoreBlock}
            </div>`;
    }

    function spsBindPlatformSeasonDrawer(container, opts) {
        if (!container || !opts) return;
        const drawer = container.querySelector(opts.drawerSelector);
        if (!drawer) return;
        const btn = drawer.querySelector('.sps-pw-drawer-btn');
        if (btn) {
            btn.addEventListener('click', ( e) => {
                e.stopPropagation();
                drawer.classList.toggle('open');
            });
        }
        drawer.querySelectorAll(opts.itemSelector).forEach(( item) => {
            item.addEventListener('click', () => {
                opts.onSelect(String(item.dataset.season || ''));
                drawer.classList.remove('open');
            });
        });
        const docCloser = ( e) => {
            if (drawer.classList.contains('open') && !drawer.contains( (e.target))) {
                drawer.classList.remove('open');
            }
        };
        if (typeof opts.registerDocClick === 'function') opts.registerDocClick(docCloser);
    }

    function spsBindPlatformChartTip(body, opts) {
        if (!body || !opts || !opts.svgSelector) return;
        const svg =  (body.querySelector(opts.svgSelector));
        if (!svg) return;
        const NS = 'http://www.w3.org/2000/svg';
        const tipG = document.createElementNS(NS, 'g');
        tipG.setAttribute('style', 'display:none; pointer-events:none;');
        svg.appendChild(tipG);
        const showTip = (x, y, node) => {
            tipG.innerHTML = '';
            const rect = document.createElementNS(NS, 'rect');
            rect.setAttribute('rx', '4');
            rect.setAttribute('y', '2');
            rect.setAttribute('height', '18');
            rect.setAttribute('fill', 'rgba(12,16,22,0.95)');
            rect.setAttribute('stroke', 'rgba(102,192,244,0.35)');
            const t = document.createElementNS(NS, 'text');
            t.setAttribute('x', '8');
            t.setAttribute('y', '15');
            t.setAttribute('font-size', '10');
            t.setAttribute('fill', '#e9ebee');
            const t1 = document.createElementNS(NS, 'tspan');
            t1.setAttribute('fill', '#66c0f4');
            t1.textContent = (node && node.dataset && node.dataset.label) || '';
            t.appendChild(t1);
            t.appendChild(document.createTextNode(opts.formatText ? opts.formatText(node) : ''));
            tipG.appendChild(rect);
            tipG.appendChild(t);
            const w = t.getComputedTextLength();
            const tipW = w + 14;
            const tipH = 24;
            const vb = ( (svg)).viewBox.baseVal;
            let tx = x + 10, ty = y - 12;
            if (tx + tipW > vb.width - 2) tx = x - tipW - 10;
            if (tx < 2) tx = 2;
            if (ty < 2) ty = y + 14;
            if (ty + tipH > vb.height - 2) ty = vb.height - tipH - 2;
            rect.setAttribute('width', String(tipW));
            tipG.setAttribute('transform', `translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`);
            tipG.style.display = 'block';
        };
        const clearHover = () => {
            svg.querySelectorAll('circle.dot.sps-dot-hover, text.num.sps-dot-hover').forEach(el => el.classList.remove('sps-dot-hover'));
        };
        svg.addEventListener('mousemove', ( e) => {
            const node =  (e.target).closest('circle[data-label], text.num[data-label]');
            clearHover();
            if (!node) { tipG.style.display = 'none'; return; }
            const seasonSel = (window.CSS && CSS.escape) ? CSS.escape(String(node.dataset.season || '')) : '';
            const dot = seasonSel ? svg.querySelector(`circle.dot[data-season="${seasonSel}"]`) : null;
            if (dot) dot.classList.add('sps-dot-hover');
            const num = seasonSel ? svg.querySelector(`text.num[data-season="${seasonSel}"]`) : null;
            if (num) num.classList.add('sps-dot-hover');
            const pt = ( (svg)).createSVGPoint();
            pt.x = e.clientX; pt.y = e.clientY;
            const ctm = ( (svg)).getScreenCTM();
            if (ctm) {
                const loc = pt.matrixTransform(ctm.inverse());
                showTip(loc.x, loc.y, node);
            }
        });
        svg.addEventListener('mouseleave', () => { tipG.style.display = 'none'; clearHover(); });
        svg.addEventListener('click', ( e) => {
            const node =  (e.target).closest('circle[data-season], text.num[data-season]');
            if (node && node.dataset.season && typeof opts.selectSeason === 'function') opts.selectSeason(String(node.dataset.season));
        });
    }

    function spsMountPlatformRosterShell(opts) {
        const isZh = opts.isZh !== false;
        const skin = opts.skin || { cls: '', corner: '12px' };
        const modal = document.createElement('div');
        modal.className = opts.modalClass;
        modal.innerHTML = `<div class="sps-pw-overlay"></div>
            <div class="sps-pw-panel sps-vp-shell${skin.cls ? ' ' + skin.cls : ''}" style="--sps-corner:${skin.corner};">
                <div class="sps-pw-header"><span class="sps-pw-header-title">${isZh ? '比赛详情' : 'Match details'}</span>
                    <span class="sps-pw-header-actions">
                        <button type="button" class="sps-md-allbtn" title="${isZh ? '展开/收起全部玩家的详表' : 'Expand/collapse all'}">${isZh ? '展开全部' : 'Expand all'}</button>
                        <button class="sps-frame-ctrl ${opts.closeClass}">&times;</button>
                    </span></div>
                <div class="sps-pw-body"><div class="sps-f5e-roster-body"><div class="sps-pw-loading">${isZh ? '读取中...' : 'Loading...'}</div></div></div>
            </div>`;
        spsPlatformShellAttrs(modal, opts.platform);
        document.body.appendChild(modal);
        spsFocusWindow(modal);
        document.dispatchEvent(new CustomEvent('sps-window-focus', { detail: { el: modal } }));
        const panel =  (modal.querySelector('.sps-pw-panel'));
        panel.addEventListener('pointerdown', () => {
            spsFocusWindow(modal);
            document.dispatchEvent(new CustomEvent('sps-window-focus', { detail: { el: modal } }));
        });
        const disposeResize = spsBindResize({ target: panel, min: { w: 420, h: 260 } });
        const header =  (modal.querySelector('.sps-pw-header'));
        let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
        header.style.cursor = 'grab';
        header.addEventListener('mousedown', ( e) => {
            const tgt =  (e.target);
            if (tgt.closest('.' + opts.closeClass) || tgt.closest('.sps-md-allbtn')) return;
            dragging = true;
            const r = panel.getBoundingClientRect();
            sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
            header.style.cursor = 'grabbing';
            panel.style.position = 'fixed'; panel.style.left = ox + 'px'; panel.style.top = oy + 'px'; panel.style.margin = '0';
            e.preventDefault();
        });
        const onMove = ( e) => {
            if (!dragging) return;
            const pos = spsClampPanelPos(panel, ox + e.clientX - sx, oy + e.clientY - sy);
            panel.style.left = pos.left + 'px'; panel.style.top = pos.top + 'px';
        };
        const onUp = () => { if (dragging) { dragging = false; header.style.cursor = 'grab'; } };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        const close = () => {
            spsUnregisterWindow(modal);
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            try { disposeResize(); } catch (e) {  }
            if (typeof opts.onClose === 'function') opts.onClose(close);
            modal.remove();
        };
        modal.querySelector('.' + opts.closeClass).addEventListener('click', close);
        modal.querySelector('.sps-pw-overlay').addEventListener('click', close);
        const bodyEl =  (modal.querySelector('.sps-f5e-roster-body'));
        bodyEl.addEventListener('click', ( e) => {
            const btn = e.target.closest ? e.target.closest('.sps-md-toggle') : null;
            if (!btn) return;
            const row = btn.closest('.sps-f5e-rt-player');
            if (!row) return;
            e.preventDefault(); e.stopPropagation();
            row.classList.toggle('open');
            btn.classList.toggle('on', row.classList.contains('open'));
        });
        const allBtn =  (modal.querySelector('.sps-md-allbtn'));
        allBtn.addEventListener('click', ( e) => {
            e.preventDefault(); e.stopPropagation();
            const on = !bodyEl.classList.contains('sps-md-all');
            bodyEl.classList.toggle('sps-md-all', on);
            bodyEl.querySelectorAll('.sps-f5e-rt-player').forEach(( r) => r.classList.remove('open'));
            bodyEl.querySelectorAll('.sps-md-toggle').forEach(( b) => b.classList.remove('on'));
            allBtn.textContent = on ? (isZh ? '收起全部' : 'Collapse all') : (isZh ? '展开全部' : 'Expand all');
        });
        return { modal, panel, bodyEl, allBtn, close };
    }

    function spsMountPlatformDataModal(cfg) {
        const isZh = cfg.isZh !== false;
        const settings = cfg.settings || {};
        const prefix = cfg.prefix || 'sps-pw';
        const extraCls = (base) => (prefix === 'sps-pw' ? base : `${base} ${prefix}-${base.slice(7)}`);
        const cornerVal = settings.sps_corner_style === 'sharp' ? '2px' : '12px';
        const cStyle = settings.sps_container_style || 'auto';
        const panelBgCls = cStyle === 'solid' ? ' sps-pw-solid' : (cStyle === 'glass' ? ' sps-pw-glass' : '');
        const isFrameModal = (settings.sps_frame_mode || 'pip') === 'modal';

        const modal = document.createElement('div');
        modal.className = 'sps-pw-modal'
            + (cfg.modalExtraClass ? ' ' + cfg.modalExtraClass : '')
            + (isFrameModal ? '' : ' sps-pw-pip-mode');
        const setMeBtnHtml = cfg.setMe
            ? `<button type="button" class="sps-frame-ctrl ${cfg.setMe.cls}" title="${isZh ? '把当前资料页设为我（比赛详情里高亮）' : 'Set current profile as me (highlight in match details)'}">★</button>`
            : '';
        const searchHtml = (cfg.search && cfg.search.enabled)
            ? `<div class="sps-pw-search-row">
                        <input type="text" class="${extraCls('sps-pw-search-input')}"${cfg.search.maxLength ? ` maxlength="${cfg.search.maxLength}"` : ''} placeholder="${cfg.search.placeholder}">
                        <button class="${extraCls('sps-pw-search-btn')}">${isZh ? '搜索' : 'Search'}</button>
                    </div>
                    <div class="${extraCls('sps-pw-search-results')}" style="display:none;"></div>`
            : '';
        modal.innerHTML = `<div class="sps-pw-overlay"></div>
            <div class="sps-pw-panel${panelBgCls}" style="--sps-corner:${cornerVal};">
                <div class="sps-pw-header"><span class="sps-pw-header-title">${cfg.title}</span><span class="sps-pw-header-actions">${cfg.headerExtraHtml || ''}${setMeBtnHtml}<button class="sps-frame-ctrl ${prefix}-refresh" title="${isZh ? '刷新（清除缓存重新查询）' : 'Refresh (clear cache)'}">↻</button><button class="sps-frame-ctrl ${prefix}-min" title="${isZh ? '最小化（挂起保留数据）' : 'Minimize'}">—</button><button class="sps-frame-ctrl ${prefix}-close">&times;</button></span></div>
                ${cfg.afterHeaderHtml || ''}
                <div class="sps-pw-body">
                    ${searchHtml}
                    <div class="${extraCls('sps-pw-result-area')}"><div class="sps-pw-loading">${isZh ? '读取中...' : 'Loading...'}</div></div>
                </div>
            </div>`;
        const focusModal = ( el) => {
            spsFocusWindow(el);
            document.dispatchEvent(new CustomEvent('sps-window-focus', { detail: { el } }));
        };
        spsPlatformShellAttrs(modal, cfg.platform);
        document.body.appendChild(modal);
        focusModal(modal);

        const panel =  (modal.querySelector('.sps-pw-panel'));
        const header =  (modal.querySelector('.sps-pw-header'));
        panel.addEventListener('pointerdown', () => { focusModal(modal); });

        if (cfg.setMe) {
            const setMeCfg = cfg.setMe;
            const setMeSel = '.' + setMeCfg.cls.trim().split(/\s+/).pop();
            const setMeBtn =  (modal.querySelector(setMeSel));
            if (setMeBtn) {
                setMeBtn.addEventListener('click', ( e) => {
                    e.stopPropagation();
                    const sid = String(cfg.steamId || '');
                    if (!/^7656\d{13}$/.test(sid)) {
                        setMeBtn.title = isZh ? '当前资料页 SteamID 无效' : 'Invalid SteamID';
                        return;
                    }
                    setMeCfg.write(sid, ( ok) => {
                        setMeBtn.classList.toggle('on', ok);
                        setMeBtn.title = ok ? (isZh ? '已设为我：' + sid : 'Set as me: ' + sid) : (isZh ? '设置失败（存储未生效）' : 'Failed (not stored)');
                    });
                });
                setMeCfg.read(( sid) => {
                    if (!modal.isConnected || !sid) return;
                    if (sid === String(cfg.steamId || '')) {
                        setMeBtn.classList.add('on');
                        setMeBtn.title = isZh ? '已设为我：' + sid : 'Set as me: ' + sid;
                    } else {
                        setMeBtn.title = isZh ? '当前设为我：' + sid + '（点此改为本页）' : 'Me: ' + sid + ' (click to change)';
                    }
                });
            }
        }

        const MIN_W = 360, MIN_H = 240, DEF_W = 560;
        if (window.innerWidth < DEF_W + 8) {
            panel.style.width = Math.max(80, window.innerWidth - 8) + 'px';
        }
        const disposeResize = spsBindResize({ target:  (panel), min: { w: MIN_W, h: MIN_H } });

        let isDragging = false, startX = 0, startY = 0, origX = 0, origY = 0;
        header.style.cursor = 'grab';
        header.addEventListener('mousedown', ( e) => {
            const tgt =  (e.target);
            if (tgt && tgt.closest && tgt.closest('.sps-pw-header-actions')) return;
            isDragging = true;
            if (typeof cfg.onDragChange === 'function') cfg.onDragChange(true);
            const rect = panel.getBoundingClientRect();
            startX = e.clientX; startY = e.clientY;
            origX = rect.left; origY = rect.top;
            header.style.cursor = 'grabbing';
            panel.style.position = 'fixed';
            panel.style.left = origX + 'px';
            panel.style.top = origY + 'px';
            panel.style.margin = '0';
            e.preventDefault();
        });
        cfg.onDoc('mousemove', ( e) => {
            if (!isDragging) return;
            const pos = spsClampPanelPos( (panel),
                origX + e.clientX - startX, origY + e.clientY - startY);
            panel.style.left = pos.left + 'px';
            panel.style.top = pos.top + 'px';
        });
        cfg.onDoc('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                header.style.cursor = 'grab';
                if (typeof cfg.onDragChange === 'function') cfg.onDragChange(false);
            }
        });

        const cleanupFns = [disposeResize];
        if (typeof cfg.onRuntimeMessage === 'function') {
            const rtListener = ( msg) => { cfg.onRuntimeMessage(msg); };
            chrome.runtime.onMessage.addListener(rtListener);
            cleanupFns.push(() => chrome.runtime.onMessage.removeListener(rtListener));
        }
        const addCleanup = ( fn) => { cleanupFns.push(fn); };

        const close = () => {
            spsUnregisterWindow(modal);
            for (const fn of cleanupFns.splice(0)) { try { fn(); } catch (e) {  } }
            if (typeof cfg.onClose === 'function') cfg.onClose();
            modal.remove();
            cfg.clearDoc();
            try { spsCloseModeFilterPop(); } catch (e) {  }
            const badge = document.querySelector(cfg.badgeSelector);
            if (badge) { badge.remove(); layoutBadges(); }
        };

        modal.querySelector('.' + prefix + '-close').addEventListener('click', close);
        modal.querySelector('.sps-pw-overlay').addEventListener('click', () => {
            const badge = document.querySelector(cfg.badgeSelector);
            if (badge) { modal.style.display = 'none'; }
            else close();
        });
        modal.querySelector('.' + prefix + '-min').addEventListener('click', () => {
            modal.style.display = 'none';
            let badge =  (document.querySelector(cfg.badgeSelector));
            if (!badge) {
                badge = document.createElement('button');
                badge.className = cfg.badgeClass;
                document.body.appendChild(badge);
                badge.addEventListener('click', () => {
                    const m =  (document.querySelector(cfg.modalSelector));
                    if (m) {
                        m.style.display = 'flex';
                        focusModal(m);
                    }
                    hideBadgeAt(badge);
                });
            }
            badge.textContent = cfg.badgeText;
            showBadgeAt(badge);
        });

        const refreshBtn = modal.querySelector('.' + prefix + '-refresh');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                refreshBtn.classList.add('spinning');
                cfg.onRefresh(() => { setTimeout(() => refreshBtn.classList.remove('spinning'), 600); });
            });
        }

        if (cfg.search && cfg.search.enabled) {
            const searchCfg = cfg.search;
            const searchInput =  (modal.querySelector('.sps-pw-search-input'));
            const searchBtn = modal.querySelector('.sps-pw-search-btn');
            const searchResults =  (modal.querySelector('.sps-pw-search-results'));
            let searchTimer = null;
            addCleanup(() => { if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; } });
            const doSearch = () => {
                const kw = String(searchInput.value || '').trim();
                if (!kw) {
                    searchResults.style.display = 'none';
                    searchResults.innerHTML = '';
                    return;
                }
                searchCfg.onSearch(kw, searchResults, searchInput);
            };
            searchInput.addEventListener('input', () => {
                clearTimeout(searchTimer);
                const kw = searchInput.value.trim();
                if (!kw) {
                    searchResults.style.display = 'none';
                    searchResults.innerHTML = '';
                    return;
                }
                searchTimer = setTimeout(doSearch, 500);
            });
            searchBtn.addEventListener('click', doSearch);
            searchInput.addEventListener('keydown', ( e) => {
                if (e.key === 'Enter') { clearTimeout(searchTimer); doSearch(); }
            });
        }

        const resultArea =  (modal.querySelector('.sps-pw-result-area'));
        return { modal, panel, resultArea, close, addCleanup };
    }

    function spsRenderRecentTrendCardHtml(rawPoints, opts) {
        const isZh = opts.isZh !== false;
        const pts = (Array.isArray(rawPoints) ? rawPoints : []).filter((p) => p && ((Number(p.rating) > 0) || (Number(p.score) > 0))).slice(-15);
        if (pts.length < 2) return '';
        const ratPts = pts.map((p, i) => ({ i, v: Number(p.rating) || 0, win: p.win, label: p.label || '', r: Number(p.rating) || 0, e: Number(p.score) || 0 })).filter((x) => x.v > 0);
        const eloPts = pts.map((p, i) => ({ i, v: Number(p.score) || 0, win: p.win, label: p.label || '', r: Number(p.rating) || 0, e: Number(p.score) || 0 })).filter((x) => x.v > 0);
        const hasRat = ratPts.length >= 2;
        const hasElo = eloPts.length >= 2;
        if (!hasRat && !hasElo) return '';
        const defaultMode = (hasRat && hasElo) ? 'both' : (hasRat ? 'rating' : 'score');
        const W = 380, H = 116, PL = 32, PR = 36, PT = 18, PB = 16;
        const n = pts.length;
        const xOf = ( i) => PL + (n > 1 ? (i * (W - PL - PR)) / (n - 1) : (W - PL - PR) / 2);

        const buildSeries = ( arr,  padRatio) => {
            const vals = arr.map((a) => a.v);
            let mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
            if (mx - mn < 0.01) { mn -= 1; mx += 1; }
            const pad = (mx - mn) * padRatio;
            mn -= pad; mx += pad;
            const yOf = ( v) => H - PB - ((v - mn) / (mx - mn)) * (H - PT - PB);
            const coords = arr.map((a) => ({ x: xOf(a.i), y: yOf(a.v), v: a.v, win: a.win, label: a.label, r: a.r, e: a.e }));
            const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
            const area = coords.length ? `${coords[0].x.toFixed(1)},${H - PB} ${line} ${coords[coords.length - 1].x.toFixed(1)},${H - PB}` : '';
            let maxIdx = 0, minIdx = 0;
            for (let k = 1; k < coords.length; k++) {
                if (coords[k].v > coords[maxIdx].v) maxIdx = k;
                if (coords[k].v < coords[minIdx].v) minIdx = k;
            }
            return { coords, line, area, mn, mx, yOf, maxIdx, minIdx };
        };

        const ratColor = '#4ade80';
        const eloColor = opts.platform === '5e' ? '#38bdf8' : '#f59e0b';
        const rSer = hasRat ? buildSeries(ratPts, 0.18) : null;
        const eSer = hasElo ? buildSeries(eloPts, 0.18) : null;
        const avgRatNum = hasRat ? ratPts.reduce((a, b) => a + b.v, 0) / ratPts.length : 0;
        const avgRat = hasRat ? avgRatNum.toFixed(2) : '';

        const pickPinned = ( ser,  singleMode) => {
            const set = new Set();
            if (!ser || !ser.coords.length) return set;
            if (singleMode && ser.coords.length <= 8) {
                ser.coords.forEach(( _,  idx) => set.add(idx));
            } else {
                set.add(ser.coords.length - 1);
                set.add(ser.maxIdx);
                if (ser.minIdx !== ser.maxIdx) set.add(ser.minIdx);
            }
            return set;
        };

        const renderSvg = ( mode) => {
            const showR = rSer && (mode === 'both' || mode === 'rating');
            const showE = eSer && (mode === 'both' || mode === 'score');
            const gridLines = [0.25, 0.5, 0.75].map((f) => {
                const y = (PT + (H - PT - PB) * f).toFixed(1);
                return `<line x1="${PL}" y1="${y}" x2="${W - PR}" y2="${y}" stroke="rgba(255,255,255,0.055)" stroke-dasharray="2,3" />`;
            }).join('');
            
            const avgY = (showR && rSer) ? rSer.yOf(avgRatNum) : 0;
            const avgLineSvg = (showR && rSer && avgRatNum > 0) ? `
                <g data-rtrend-avg="${avgRat}">
                    <line x1="${PL}" y1="${avgY.toFixed(1)}" x2="${W - PR}" y2="${avgY.toFixed(1)}" stroke="rgba(74,222,128,0.52)" stroke-width="1.1" stroke-dasharray="4,3" />
                    <rect x="${PL + 2}" y="${(avgY - 12).toFixed(1)}" width="${isZh ? 42 : 46}" height="11" rx="2.5" fill="rgba(11,15,22,0.88)" stroke="rgba(74,222,128,0.4)" stroke-width="0.7" />
                    <text x="${PL + 5}" y="${(avgY - 3.8).toFixed(1)}" fill="#4ade80" font-size="8" font-weight="700">${isZh ? '均 ' : 'Avg '}${avgRat}</text>
                </g>` : '';
            const rPinned = showR && rSer ? pickPinned(rSer, mode === 'rating') : new Set();
            const ePinned = showE && eSer ? pickPinned(eSer, mode === 'score') : new Set();

            const rSvg = showR && rSer ? `
                <polygon points="${rSer.area}" fill="${ratColor}" fill-opacity="${mode === 'both' ? '0.09' : '0.16'}" />
                <polyline points="${rSer.line}" fill="none" stroke="${ratColor}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" />
                ${rSer.coords.map((c, idx) => {
                    const dotFill = c.win === true ? '#4ade80' : (c.win === false ? '#f87171' : ratColor);
                    const ly = (idx === rSer.minIdx && rSer.minIdx !== rSer.maxIdx) ? (c.y + 11.5) : (c.y - 6);
                    const pinnedTxt = rPinned.has(idx)
                        ? `<text x="${c.x.toFixed(1)}" y="${Math.max(9, Math.min(H - 3, ly)).toFixed(1)}" text-anchor="middle" fill="#e2e8f0" font-size="8.2" font-weight="700" paint-order="stroke" stroke="rgba(11,15,22,0.92)" stroke-width="2.6">${c.v.toFixed(2)}</text>`
                        : '';
                    const tip = `${c.label ? c.label + ' · ' : ''}Rat ${c.r.toFixed(2)}${c.e > 0 ? ' · ELO ' + Math.round(c.e) : ''}`;
                    return `${pinnedTxt}<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="2.8" fill="${dotFill}" stroke="#0b0f16" stroke-width="1" />
                        <circle class="sps-vp-rtrend-hit" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="9" fill="transparent" data-rx="${c.x.toFixed(1)}" data-ry="${c.y.toFixed(1)}" data-rtip="${esc(tip)}" />`;
                }).join('')}
                <text x="${PL - 4}" y="${PT + 3}" text-anchor="end" fill="${ratColor}" font-size="8" opacity="0.8">${rSer.mx.toFixed(2)}</text>
                <text x="${PL - 4}" y="${H - PB}" text-anchor="end" fill="${ratColor}" font-size="8" opacity="0.65">${rSer.mn.toFixed(2)}</text>
            ` : '';
            const eSvg = showE && eSer ? `
                ${mode === 'score' ? `<polygon points="${eSer.area}" fill="${eloColor}" fill-opacity="0.16" />` : ''}
                <polyline points="${eSer.line}" fill="none" stroke="${eloColor}" stroke-width="${mode === 'both' ? '1.5' : '1.9'}"${mode === 'both' ? ' stroke-dasharray="4,2.5"' : ''} stroke-linejoin="round" stroke-linecap="round" />
                ${eSer.coords.map((c, idx) => {
                    const ly = (idx === eSer.minIdx && eSer.minIdx !== eSer.maxIdx) ? (c.y + 11.5) : (c.y - 6);
                    const showLbl = mode === 'score' ? ePinned.has(idx) : (idx === eSer.coords.length - 1);
                    const pinnedTxt = showLbl
                        ? `<text x="${c.x.toFixed(1)}" y="${Math.max(9, Math.min(H - 3, ly)).toFixed(1)}" text-anchor="middle" fill="${eloColor}" font-size="8.2" font-weight="700" paint-order="stroke" stroke="rgba(11,15,22,0.92)" stroke-width="2.6">${Math.round(c.v)}</text>`
                        : '';
                    const tip = `${c.label ? c.label + ' · ' : ''}${c.r > 0 ? 'Rat ' + c.r.toFixed(2) + ' · ' : ''}ELO ${Math.round(c.v)}`;
                    return `${pinnedTxt}<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${mode === 'both' ? '2.2' : '2.8'}" fill="${eloColor}" stroke="#0b0f16" stroke-width="1" />
                        ${mode === 'score' ? `<circle class="sps-vp-rtrend-hit" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="9" fill="transparent" data-rx="${c.x.toFixed(1)}" data-ry="${c.y.toFixed(1)}" data-rtip="${esc(tip)}" />` : ''}`;
                }).join('')}
                <text x="${W - PR + 4}" y="${PT + 3}" text-anchor="start" fill="${eloColor}" font-size="8" opacity="0.8">${Math.round(eSer.mx)}</text>
                <text x="${W - PR + 4}" y="${H - PB}" text-anchor="start" fill="${eloColor}" font-size="8" opacity="0.65">${Math.round(eSer.mn)}</text>
            ` : '';
            return `<svg class="sps-vp-rtrend-svg" data-rtrend-pane="${mode}" viewBox="0 0 ${W} ${H}" style="display:${mode === defaultMode ? 'block' : 'none'};">${gridLines}${avgLineSvg}<line class="sps-vp-rtrend-cross" x1="0" y1="${PT}" x2="0" y2="${H - PB}" stroke="rgba(255,255,255,0.22)" stroke-dasharray="2,2" style="display:none;" />${eSvg}${rSvg}</svg>`;
        };

        const eloDelta = hasElo ? Math.round(eloPts[eloPts.length - 1].v - eloPts[0].v) : 0;
        const deltaStr = hasElo ? (eloDelta >= 0 ? `+${eloDelta}` : String(eloDelta)) : '';
        const summaryParts = [];
        if (avgRat) summaryParts.push(`${isZh ? '均 Rat ' : 'Avg '}${avgRat}`);
        if (hasElo) summaryParts.push(`ELO ${deltaStr}`);
        const tabs = [];
        if (hasRat && hasElo) tabs.push(`<button type="button" class="sps-vp-rtrend-tab${defaultMode === 'both' ? ' active' : ''}" data-rtrend-mode="both">${isZh ? '双线' : 'Both'}</button>`);
        if (hasRat) tabs.push(`<button type="button" class="sps-vp-rtrend-tab${defaultMode === 'rating' ? ' active' : ''}" data-rtrend-mode="rating">Rating</button>`);
        if (hasElo) tabs.push(`<button type="button" class="sps-vp-rtrend-tab${defaultMode === 'score' ? ' active' : ''}" data-rtrend-mode="score">${isZh ? '分数' : 'ELO'}</button>`);

        return `<div class="sps-vp-rtrend sps-card-section">
            <div class="sps-vp-rtrend-head">
                <div class="sps-vp-rtrend-title">${isZh ? `近 ${pts.length} 场走势` : `Last ${pts.length} Trend`}${summaryParts.length ? `<span class="sps-vp-rtrend-sum">${esc(summaryParts.join(' · '))}</span>` : ''}</div>
                <div class="sps-vp-rtrend-tabs">${tabs.join('')}</div>
            </div>
            <div class="sps-vp-rtrend-body">
                ${hasRat && hasElo ? renderSvg('both') : ''}
                ${hasRat ? renderSvg('rating') : ''}
                ${hasElo ? renderSvg('score') : ''}
                <div class="sps-vp-rtrend-tip" style="display:none;"></div>
            </div>
        </div>`;
    }

    function spsBindRecentTrendCard(container) {
        if (!container) return;
        const card =  (container.querySelector('.sps-vp-rtrend'));
        if (!card || card.dataset.rtrendBound === '1') return;
        card.dataset.rtrendBound = '1';
        const body =  (card.querySelector('.sps-vp-rtrend-body'));
        const tipEl =  (card.querySelector('.sps-vp-rtrend-tip'));
        const hideTip = () => {
            if (tipEl) tipEl.style.display = 'none';
            card.querySelectorAll('.sps-vp-rtrend-cross').forEach(( ln) => { ln.style.display = 'none'; });
        };
        card.addEventListener('click', ( e) => {
            const btn = e.target && e.target.closest ? e.target.closest('[data-rtrend-mode]') : null;
            if (!btn) return;
            const mode = btn.getAttribute('data-rtrend-mode');
            hideTip();
            card.querySelectorAll('[data-rtrend-mode]').forEach((b) => b.classList.toggle('active', b === btn));
            card.querySelectorAll('[data-rtrend-pane]').forEach(( svg) => {
                svg.style.display = svg.getAttribute('data-rtrend-pane') === mode ? 'block' : 'none';
            });
        });
        if (body && tipEl) {
            body.addEventListener('mousemove', ( e) => {
                const hit = e.target && e.target.closest ? e.target.closest('.sps-vp-rtrend-hit') : null;
                if (!hit) { hideTip(); return; }
                const svg = hit.closest('svg');
                const cross = svg && svg.querySelector('.sps-vp-rtrend-cross');
                const rx = hit.getAttribute('data-rx') || '0';
                if (cross) { cross.setAttribute('x1', rx); cross.setAttribute('x2', rx); cross.style.display = 'block'; }
                tipEl.textContent = hit.getAttribute('data-rtip') || '';
                tipEl.style.display = 'block';
                const rect = body.getBoundingClientRect();
                const lx = e.clientX - rect.left;
                const onRight = lx > rect.width * 0.55;
                tipEl.style.left = onRight ? 'auto' : Math.min(rect.width - 10, Math.max(6, lx + 10)) + 'px';
                tipEl.style.right = onRight ? Math.min(rect.width - 10, Math.max(6, rect.width - lx + 10)) + 'px' : 'auto';
            });
            body.addEventListener('mouseleave', hideTip);
        }
    }

    function spsRenderRosterPlayerBodyHtml(cfg) {
        const isZh = cfg.isZh !== false;
        return `<div class="sps-md-line">
                ${cfg.ava ? `<img class="sps-f5e-rt-ava" src="${cfg.ava}" alt="" referrerpolicy="no-referrer">` : '<span class="sps-f5e-rt-ava"></span>'}
                <div class="sps-f5e-rt-main">
                    <div class="sps-f5e-rt-top">${cfg.topHtml}</div>
                    <div class="sps-f5e-rt-stats">${cfg.statsHtml}</div>
                </div>
                <button type="button" class="sps-md-toggle" title="${isZh ? '展开/收起本场全部详表' : 'Toggle all details'}">${isZh ? '详情' : 'INFO'}<b>${cfg.chipCount}</b></button>
            </div>
            <div class="sps-md-detail sps-vp-drawer-grid">${cfg.detailHtml}</div>`;
    }
