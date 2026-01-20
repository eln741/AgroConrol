(function(){
        /* Toggle serre */
        const btn = document.getElementById('toggle-serre');
        const label = document.getElementById('toggle-label');
        const indicator = document.getElementById('status-indicator');
        const etat = document.getElementById('etat-serre');
        let on = false;
        btn.addEventListener('click', function(){
            on = !on;
            btn.classList.toggle('on', on);
            btn.setAttribute('aria-pressed', String(on));
            indicator.classList.toggle('on', on);
            if(on){
                label.textContent = 'Éteindre la serre';
                etat.textContent = 'État : Allumée';
            } else {
                label.textContent = 'Allumer la serre';
                etat.textContent = 'État : Éteinte';
            }
            // TODO: ici déclencher appel API pour contrôler la serre
        });

        /* Gestion des données simulées */
        const ddHum = document.getElementById('hum-sol');
        const ddTemp = document.getElementById('temp');
        const ddLum = document.getElementById('lum');
        const inputHum = document.getElementById('input-hum');
        const inputTemp = document.getElementById('input-temp');
        const inputLum = document.getElementById('input-lum');
        const btnApply = document.getElementById('btn-apply');
        const btnReset = document.getElementById('btn-reset');
        const sunStatus = document.getElementById('sun-status');

        // thresholds for luminosity (in lux)
        // >20000: soleil, 5000-20000: nuageux, <5000: nuit
        function evaluateLuminosity(lx){
            if (lx === null || lx === undefined || isNaN(lx)) return '--';
            if (lx > 20000) return 'soleil';
            if (lx >= 5000) return 'nuageux';
            return 'nuit';
        }

        const inputTemp = document.getElementById("input-target-temp");




        function updateSunStatus(lx){
            const state = evaluateLuminosity(lx);
            sunStatus.textContent = 'Statut luminosité : ' + (state === '--' ? '--' : state);
            sunStatus.classList.remove('sunny','cloudy','night');
            if(state === 'soleil') sunStatus.classList.add('sunny');
            else if(state === 'nuageux') sunStatus.classList.add('cloudy');
            else if(state === 'nuit') sunStatus.classList.add('night');
        }

        function loadFromStorage(){
            try{
                const raw = localStorage.getItem('serre.data');
                if(!raw) return null;
                return JSON.parse(raw);
            } catch(e){ return null; }
        }

        function saveToStorage(obj){
            try{ localStorage.setItem('serre.data', JSON.stringify(obj)); } catch(e){}
        }

        function applyValues(obj){
            if(!obj) return;
            ddHum.textContent = (obj.hum != null && obj.hum !== '') ? (obj.hum + ' %') : '-- %';
            ddTemp.textContent = (obj.temp != null && obj.temp !== '') ? (obj.temp + ' °C') : '-- °C';
            ddLum.textContent = (obj.lum != null && obj.lum !== '') ? (obj.lum + ' lx') : '-- lx';
            updateSunStatus(Number(obj.lum));
        }

        // initialize from storage
        (function initData(){
            const stored = loadFromStorage();
            if(stored){
                inputHum.value = stored.hum || '';
                inputTemp.value = stored.temp || '';
                inputLum.value = stored.lum || '';
                applyValues(stored);
            } else {
                updateSunStatus(null);
            }
        })();

        btnApply.addEventListener('click', function(){
            const obj = {
                hum: inputHum.value === '' ? '' : Number(inputHum.value),
                temp: inputTemp.value === '' ? '' : Number(inputTemp.value),
                lum: inputLum.value === '' ? '' : Number(inputLum.value)
            };
            applyValues(obj);
            saveToStorage(obj);
        });

        btnReset.addEventListener('click', function(){
            inputHum.value = '';
            inputTemp.value = '';
            inputLum.value = '';
            localStorage.removeItem('serre.data');
            applyValues({hum:'', temp:'', lum:''});
        });

        /* Gestionnaire controls (irrigation, ventilation, fan, auto, target temp) */
        const controlsKey = 'serre.controls';
        const controlIds = {
            irrigation: { btn: document.getElementById('btn-irrigation'), status: document.getElementById('status-irrigation') },
            ventilation: { btn: document.getElementById('btn-ventilation'), status: document.getElementById('status-ventilation') },
            fan: { btn: document.getElementById('btn-fan'), status: document.getElementById('status-fan') },
            auto: { btn: document.getElementById('btn-auto'), status: document.getElementById('status-auto') }
        };
        const inputTarget = document.getElementById('input-target-temp');
        const btnSaveSettings = document.getElementById('btn-save-settings');

        function loadControls(){
            try{ const raw = localStorage.getItem(controlsKey); return raw ? JSON.parse(raw) : null; } catch(e){ return null; }
        }
        function saveControls(obj){ try{ localStorage.setItem(controlsKey, JSON.stringify(obj)); } catch(e){} }

        function updateControlUI(state){
            // state: {irrigation:boolean, ventilation:boolean, fan:boolean, auto:boolean, targetTemp:number}
            if(!state) state = {};
            Object.keys(controlIds).forEach(k=>{
                const on = !!state[k];
                const entry = controlIds[k];
                entry.btn.classList.toggle('on', on);
                entry.btn.textContent = on ? (k==='auto' ? 'Désactiver Auto' : 'Arrêter') : (k==='fan' ? 'Allumer' : 'Démarrer');
                entry.status.textContent = 'État : ' + (on ? (k==='fan' ? 'allumé' : 'en cours') : (k==='auto' ? 'manuel' : 'arrêtée'));
            });
            if(state.targetTemp != null && state.targetTemp !== '') inputTarget.value = state.targetTemp;
        }

        // initialize controls
        (function initControls(){
            const stored = loadControls();
            if(stored) updateControlUI(stored);
        })();

        Object.keys(controlIds).forEach(k=>{
            const entry = controlIds[k];
            entry.btn.addEventListener('click', function(){
                const cur = loadControls() || {};
                cur[k] = !cur[k];
                saveControls(cur);
                updateControlUI(cur);
                // TODO: call API to control hardware
            });
        });

        btnSaveSettings.addEventListener('click', function(){
            const cur = loadControls() || {};
            const v = inputTarget.value;
            cur.targetTemp = v === '' ? '' : Number(v);
            saveControls(cur);
            updateControlUI(cur);
        });


    })();