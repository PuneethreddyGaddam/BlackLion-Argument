document.addEventListener('DOMContentLoaded', function () {

    // ─── Per-section accent colors (must match CSS vars) ─────────────────────────
    var accentColors = {
        opening: '#e8d5b0',
        part1: '#7eb8d4',
        part2: '#c97c5d',
        part3: '#9b84c4',
        part4: '#5d8c5d',
        part5: '#d4a04a',
        part6: '#a8c5a0'
    };

    // ─── Elements ────────────────────────────────────────────────────────────────
    var progressBar = document.getElementById('progress-bar');
    var stepDots = document.querySelectorAll('.step-dot');
    var sections = document.querySelectorAll('section');
    var toastEl = document.getElementById('toast');

    // Section order for progress calculation
    var sectionIds = ['opening', 'part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'bibliography'];

    // ─── TIME/SPACE: Update progress bar + step dots ──────────────────────────────
    function updateProgress(id) {
        var idx = sectionIds.indexOf(id);
        if (idx < 0) return;
        var pct = (idx / (sectionIds.length - 1)) * 100;
        if (progressBar) progressBar.style.width = pct + '%';

        // Step dots (only 7, skip bibliography)
        stepDots.forEach(function (dot, i) {
            dot.classList.toggle('active', i === idx);
        });
    }

    // ─── COLOR: Switch accent on progress bar per section ─────────────────────────
    function updateAccent(id) {
        var color = accentColors[id];
        if (!color) return;
        if (progressBar) {
            progressBar.style.background = color;
            progressBar.style.boxShadow = '0 0 8px ' + color;
        }
        // Activate the matching step dot
        stepDots.forEach(function (dot) {
            if (dot.getAttribute('data-target') === id) {
                dot.style.background = color;
            }
        });
    }
    function setNarrativeMood(id) {
        var intense = (id === 'part3' || id === 'part4');
        var warm = (id === 'part6' || id === 'bibliography');
        document.body.classList.remove('mood-normal', 'mood-intense', 'mood-warm');
        if (intense) document.body.classList.add('mood-intense');
        else if (warm) document.body.classList.add('mood-warm');
        else document.body.classList.add('mood-normal');
    }

    // ─── Step dot click navigation ────────────────────────────────────────────────
    stepDots.forEach(function (dot) {
        dot.addEventListener('click', function () {
            var target = document.getElementById(dot.getAttribute('data-target'));
            if (target) target.scrollIntoView({ behavior: 'smooth' });
        });
    });

    // ─── Audio Engine ────────────────────────────────────────────────────────────
    var audioCtx;
    function getCtx() {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        return audioCtx;
    }

    function tone(freq, type, duration, volume, delay) {
        type = type || 'sine';
        duration = duration || 0.5;
        volume = volume || 0.04;
        delay = delay || 0;
        try {
            var ctx = getCtx();
            var t = ctx.currentTime + delay;
            var osc = ctx.createOscillator();
            var gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t);
            osc.connect(gain);
            gain.connect(ctx.destination);
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(volume, t + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
            osc.start(t);
            osc.stop(t + duration);
        } catch (e) { }
    }

    function chimePage() {
        tone(523.25, 'triangle', 0.6, 0.035, 0);
        tone(659.25, 'triangle', 0.5, 0.025, 0.12);
        tone(783.99, 'triangle', 0.4, 0.018, 0.25);
    }

    function popSound() { tone(880, 'sine', 0.08, 0.03, 0); }

    function choiceSound(variant) {
        var chords = [[392, 523, 659], [311, 415, 523], [440, 554, 659]];
        var ch = chords[variant] || chords[0];
        ch.forEach(function (f, i) { tone(f, 'triangle', 0.9, 0.03, i * 0.06); });
    }

    function whoosh() {
        try {
            var ctx = getCtx();
            var buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
            var data = buf.getChannelData(0);
            for (var i = 0; i < data.length; i++) {
                data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
            }
            var src = ctx.createBufferSource();
            var gain = ctx.createGain();
            var filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(900, ctx.currentTime);
            filter.frequency.linearRampToValueAtTime(200, ctx.currentTime + 0.5);
            src.buffer = buf;
            src.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            gain.gain.setValueAtTime(0.12, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
            src.start();
        } catch (e) { }
    }

    var sectionSounds = {
        opening: function () { chimePage(); },
        part1: function () { tone(261.63, 'triangle', 1.2, 0.03); tone(329.63, 'triangle', 1.0, 0.02, 0.2); },
        part2: function () { tone(220, 'sine', 1.4, 0.025); tone(277.18, 'sine', 1.2, 0.02, 0.3); },
        part3: function () { chimePage(); },
        part4: function () { tone(196, 'triangle', 1.5, 0.03); tone(246.94, 'triangle', 1.2, 0.02, 0.35); },
        part5: function () { whoosh(); },
        part6: function () { tone(392, 'triangle', 1.2, 0.03); tone(493.88, 'triangle', 1.0, 0.025, 0.2); tone(587.33, 'triangle', 0.9, 0.02, 0.45); }
    };

    // ─── Particle burst ───────────────────────────────────────────────────────────
    function burst(x, y, color) {
        color = color || '#fff';
        for (var i = 0; i < 14; i++) {
            var el = document.createElement('div');
            el.className = 'particle';
            var angle = Math.random() * Math.PI * 2;
            var dist = 40 + Math.random() * 60;
            el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;' +
                'background:' + color + ';' +
                '--dx:' + (Math.cos(angle) * dist) + 'px;' +
                '--dy:' + (Math.sin(angle) * dist) + 'px;';
            document.body.appendChild(el);
            (function (node) { setTimeout(function () { node.remove(); }, 900); })(el);
        }
    }

    // ─── Toast ────────────────────────────────────────────────────────────────────
    var toastTimer = null;
    function showToast(text) {
        clearTimeout(toastTimer);
        toastEl.textContent = text;
        toastEl.classList.add('show');
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3800);
    }

    var conflictMessages = {
        quiet: {
            fail: "You graded Quiet as F. Silence is often mistaken for absence. Not all learning is loud.",
            mid: "You graded Quiet as average. Why is silence seen as less than? Contribution can be listening deeply.",
            high: "You valued presence beyond volume. Reflection and observation are forms of participation too."
        },
        curious: {
            fail: "Curiosity can be misread as disruption. Questions challenge systems. Do we punish curiosity unintentionally?",
            mid: "Curiosity matters, but perception can still limit how it is rewarded.",
            high: "You rewarded inquiry. Growth begins with questions. Curiosity drives learning beyond the syllabus."
        },
        collaborative: {
            fail: "Teamwork is often undervalued in individual grading systems. Collaboration builds skills tests cannot measure.",
            mid: "Collaborative effort is visible, but it is still often under-credited.",
            high: "You recognized the power of shared learning. Education is both individual and collective."
        },
        reflective: {
            fail: "Low grades for reflective students often reward visibility over understanding.",
            mid: "Reflection is frequently graded in the middle because it is quieter than performance.",
            high: "You recognized that engagement can be internal, thoughtful, and still rigorous."
        }
    };

    var gradeBoard = document.getElementById('grade-board');
    var feedbackEl = document.getElementById('grade-feedback');
    var endingEl = document.getElementById('grade-ending');
    var gameActive = false;
    var gameStart = 0;
    var bubbleEls = {
        curious: document.getElementById('bubble-curious'),
        reflective: document.getElementById('bubble-reflective'),
        collaborative: document.getElementById('bubble-collaborative'),
        quiet: document.getElementById('bubble-quiet')
    };
    var selectedBubbleType = '';
    var gradedTypes = {};

    function setSelectedBubble(type) {
        selectedBubbleType = type;
        Object.keys(bubbleEls).forEach(function (key) {
            if (bubbleEls[key]) bubbleEls[key].classList.toggle('selected', key === type);
        });
    }

    Object.keys(bubbleEls).forEach(function (key) {
        var bubble = bubbleEls[key];
        if (!bubble) return;
        bubble.addEventListener('click', function () {
            setSelectedBubble(key);
            if (feedbackEl) {
                feedbackEl.classList.remove('show', 'good', 'bad');
                feedbackEl.textContent = '';
            }
            if (endingEl) endingEl.classList.remove('show');
        });
    });

    function moveBubble(el, x, y, maxX, maxY) {
        if (!el) return;
        var cx = Math.max(8, Math.min(x, maxX));
        var cy = Math.max(8, Math.min(y, maxY));
        el.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
    }

    function animateGradeBoard(now) {
        if (!gameStart) gameStart = now;
        var t = now - gameStart;
        if (gradeBoard && gameActive) {
            var w = gradeBoard.clientWidth;
            var h = gradeBoard.clientHeight;
            var maxX = w - 110;
            var maxY = h - 98;

            moveBubble(
                bubbleEls.curious,
                w * 0.66 + Math.sin(t * 0.0012) * 70,
                h * 0.22 + Math.cos(t * 0.001) * 30,
                maxX,
                maxY
            );

            moveBubble(
                bubbleEls.reflective,
                w * 0.26 + Math.sin(t * 0.00045) * 30,
                h * 0.56 + Math.cos(t * 0.0004) * 22,
                maxX,
                maxY
            );

            moveBubble(
                bubbleEls.collaborative,
                w * 0.76 + Math.sin(t * 0.0018) * 45,
                h * 0.64 + Math.abs(Math.sin(t * 0.0022)) * 26,
                maxX,
                maxY
            );

            // Quiet/white bubble: smoother bounded motion so it never clips.
            moveBubble(
                bubbleEls.quiet,
                w * 0.54 + Math.sin(t * 0.0009) * 40,
                h * 0.38 + Math.cos(t * 0.0008) * 24,
                maxX,
                maxY
            );
        }
        requestAnimationFrame(animateGradeBoard);
    }
    requestAnimationFrame(animateGradeBoard);

    // ─── Scroll animation helpers ─────────────────────────────────────────────────
    function animateIn(el) {
        if (!el) return;
        el.classList.remove('animate-in');
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { el.classList.add('animate-in'); });
        });
    }

    function makeVisible(el) {
        if (!el) return;
        el.classList.remove('visible');
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { el.classList.add('visible'); });
        });
    }

    // ─── Intersection Observer ────────────────────────────────────────────────────
    var activeSectionId = '';
    var audioUnlocked = false;

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            var id = entry.target.id;
            var section = entry.target;

            if (entry.isIntersecting) {
                // Animate images in
                section.querySelectorAll('.bg-layer, .split-side').forEach(function (bg) {
                    makeVisible(bg);
                });
                // Animate text
                animateIn(section.querySelector('h1'));
                animateIn(section.querySelector('.subtitle'));
                animateIn(section.querySelector('.section-badge'));

                // Bibliography stagger
                if (id === 'bibliography') {
                    document.querySelectorAll('.bib-item').forEach(function (item, i) {
                        item.classList.remove('animate-in');
                        setTimeout(function () { item.classList.add('animate-in'); }, 200 + i * 110);
                    });
                }

                if (id !== activeSectionId) {
                    activeSectionId = id;

                    // TIME/SPACE + COLOR
                    updateProgress(id);
                    updateAccent(id);
                    setNarrativeMood(id);

                    // Sound
                    if (audioUnlocked && sectionSounds[id]) sectionSounds[id]();
                }

                // Part 1 crossfade
                if (id === 'part1') {
                    setTimeout(function () {
                        var bg2 = document.getElementById('bg-part1-2');
                        var bg1 = document.getElementById('bg-part1-1');
                        if (bg2) { bg2.style.transition = 'opacity 2s ease'; bg2.style.opacity = '1'; }
                        if (bg1) { bg1.style.opacity = '0.2'; }
                    }, 2200);
                }
                if (id === 'part3') gameActive = true;

            } else {
                section.querySelectorAll('.bg-layer, .split-side').forEach(function (bg) {
                    bg.classList.remove('visible');
                });
                var h1 = section.querySelector('h1');
                var sub = section.querySelector('.subtitle');
                var bdg = section.querySelector('.section-badge');
                if (h1) h1.classList.remove('animate-in');
                if (sub) sub.classList.remove('animate-in');
                if (bdg) bdg.classList.remove('animate-in');
                if (id === 'part3') gameActive = false;
            }
        });
    }, { threshold: 0.45 });

    sections.forEach(function (s) { observer.observe(s); });

    // ─── Audio unlock ─────────────────────────────────────────────────────────────
    function unlockAudio() {
        if (audioUnlocked) return;
        getCtx();
        audioUnlocked = true;
    }
    document.addEventListener('click', unlockAudio, { once: true });
    document.addEventListener('scroll', unlockAudio, { once: true });

    // ─── Buttons ──────────────────────────────────────────────────────────────────
    var btnColors = ['#9cc4ff', '#9b84c4', '#f0c98a', '#f7a8a8', '#d9dde6'];

    document.querySelectorAll('.grade-btn').forEach(function (btn, index) {
        btn.addEventListener('mouseenter', function () {
            if (audioUnlocked) popSound();
        });

        btn.addEventListener('click', function () {
            var grade = btn.getAttribute('data-grade');
            if (!selectedBubbleType) {
                if (feedbackEl) {
                    feedbackEl.classList.remove('good', 'bad');
                    feedbackEl.classList.add('show');
                    feedbackEl.textContent = "Select one student bubble first.";
                }
                showToast('Pick a bubble first');
                return;
            }
            unlockAudio();
            document.querySelectorAll('.grade-btn').forEach(function (b) { b.classList.remove('selected'); });
            btn.classList.add('selected');
            btn.classList.remove('pop');
            requestAnimationFrame(function () { btn.classList.add('pop'); });
            var rect = btn.getBoundingClientRect();
            burst(rect.left + rect.width / 2, rect.top + rect.height / 2, btnColors[index % btnColors.length]);
            choiceSound(index);
            if (gradeBoard) {
                gradeBoard.classList.remove('grade-high', 'grade-mid', 'grade-low');
                if (grade === 'A' || grade === 'B') gradeBoard.classList.add('grade-high');
                else if (grade === 'C') gradeBoard.classList.add('grade-mid');
                else gradeBoard.classList.add('grade-low');
            }
            if (feedbackEl) {
                feedbackEl.classList.remove('show', 'good', 'bad');
                feedbackEl.classList.add('show');
                if (grade === 'A' || grade === 'B') feedbackEl.classList.add('good');
                if (grade === 'D' || grade === 'F') feedbackEl.classList.add('bad');
                var band = (grade === 'F') ? 'fail' : ((grade === 'A' || grade === 'B') ? 'high' : 'mid');
                var set = conflictMessages[selectedBubbleType] || {};
                feedbackEl.textContent = set[band] || "Participation can look many different ways.";
            }

            gradedTypes[selectedBubbleType] = true;
            if (endingEl) {
                var allDone =
                    gradedTypes.curious &&
                    gradedTypes.reflective &&
                    gradedTypes.collaborative &&
                    gradedTypes.quiet;
                if (allDone) {
                    endingEl.textContent =
                        "Did you notice patterns in your grading? Grades often reflect perception as much as performance. " +
                        "When we reward only visible behaviors, we silence others.";
                    endingEl.classList.add('show');
                }
            }
            showToast('Grade selected: ' + grade);
        });
    });

    // ─── Initialize progress on load ─────────────────────────────────────────────
    updateProgress('opening');
    updateAccent('opening');
    setNarrativeMood('opening');

});

