// Praktikum - клиентски скриптове (jQuery се зарежда в layout-а).
$(function () {
    // Отваряне и затваряне на менюто на малки екрани.
    $('.nav-toggle').on('click', function () {
        var isOpen = $('#site-nav').toggleClass('is-open').hasClass('is-open');
        $(this).attr('aria-expanded', isOpen);
    });

    // Падащи менюта: отварят се с клик, затварят се при клик навън или с Escape.
    function closeDropdowns(except) {
        $('.nav-dropdown.is-open').not(except).removeClass('is-open')
            .children('.nav-trigger').attr('aria-expanded', 'false');
    }

    $('.nav-trigger').on('click', function (event) {
        event.stopPropagation();
        var $dropdown = $(this).closest('.nav-dropdown');
        closeDropdowns($dropdown);
        var isOpen = $dropdown.toggleClass('is-open').hasClass('is-open');
        $(this).attr('aria-expanded', isOpen);
    });

    $(document).on('click', function (event) {
        if (!$(event.target).closest('.nav-dropdown').length) {
            closeDropdowns();
        }
    });

    $(document).on('keydown', function (event) {
        if (event.key === 'Escape') {
            closeDropdowns();
        }
    });

    initEffects();
    initAccessibility();

    // Бутоните за демо акаунти попълват формата за вход (парола и имейл са публични демо данни).
    $('.demo-fill').on('click', function () {
        $('#Email').val($(this).data('email'));
        $('#Password').val($(this).data('password'));
        $('#Password').trigger('focus');
    });

    // Плавно появяване на секции при превъртане.
    var revealItems = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && revealItems.length) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        revealItems.forEach(function (item) { observer.observe(item); });
    } else {
        revealItems.forEach(function (item) { item.classList.add('is-visible'); });
    }

    initChat();
    initLanguagePicker();
});

// ------------------------------------------------------- визуални ефекти
// Всички ефекти се пропускат, ако потребителят е поискал намалено движение.
function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
        || document.documentElement.getAttribute('data-motion') === 'reduce';
}

function initEffects() {
    var header = document.querySelector('.site-header');
    var bar = document.querySelector('.scroll-progress');

    function onScroll() {
        var doc = document.documentElement;
        var max = doc.scrollHeight - doc.clientHeight;
        if (bar) {
            bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
        }
        if (header) {
            header.classList.toggle('is-scrolled', window.scrollY > 4);
        }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Поредност на влизане за картите в мрежите (--i се ползва от CSS за забавянето).
    document.querySelectorAll('.card-grid, .action-grid').forEach(function (grid) {
        Array.prototype.forEach.call(grid.children, function (child, index) {
            child.style.setProperty('--i', index);
            var stamp = child.querySelector('.deadline-stamp');
            if (stamp) {
                stamp.style.setProperty('--i', index);
            }
        });
    });

    if (prefersReducedMotion()) {
        return;
    }

    // Заглавието на първа страница: всяка дума излиза поотделно.
    // Обвиват се само текстовите възли; елементите (подчертаване, маркер) остават цели.
    document.querySelectorAll('.headline').forEach(function (headline) {
        var index = 0;
        Array.prototype.slice.call(headline.childNodes).forEach(function (node) {
            if (node.nodeType === Node.TEXT_NODE) {
                var parts = node.textContent.split(/(\s+)/);
                var fragment = document.createDocumentFragment();
                parts.forEach(function (part) {
                    if (!part.trim()) {
                        fragment.appendChild(document.createTextNode(part));
                        return;
                    }
                    var span = document.createElement('span');
                    span.className = 'word';
                    span.style.setProperty('--i', index++);
                    span.textContent = part;
                    fragment.appendChild(span);
                });
                headline.replaceChild(fragment, node);
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                node.classList.add('word');
                node.style.setProperty('--i', index++);
            }
        });
    });

    // Печатът се завърта допълнително според превъртането на страницата.
    var stamp = document.querySelector('.stamp');
    if (stamp) {
        window.addEventListener('scroll', function () {
            stamp.style.setProperty('--scroll-turn', (window.scrollY / 4) + 'deg');
        }, { passive: true });
    }

    // Водещата карта на таблото и обявите се накланят леко към курсора.
    document.querySelectorAll('.action-lead, .front-index').forEach(function (card) {
        card.classList.add('tilt');
        card.addEventListener('pointermove', function (event) {
            var rect = card.getBoundingClientRect();
            var x = (event.clientX - rect.left) / rect.width - 0.5;
            var y = (event.clientY - rect.top) / rect.height - 0.5;
            card.style.setProperty('--ry', (x * 6) + 'deg');
            card.style.setProperty('--rx', (-y * 6) + 'deg');
        });
        card.addEventListener('pointerleave', function () {
            card.style.setProperty('--ry', '0deg');
            card.style.setProperty('--rx', '0deg');
        });
    });

    // Числата в статистиките се "качват" до стойността си.
    document.querySelectorAll('.stat-value').forEach(function (el) {
        var text = el.textContent.trim();
        if (!/^\d+$/.test(text) || prefersReducedMotion()) {
            return;
        }
        var target = parseInt(text, 10);
        var start = null;
        function step(ts) {
            start = start || ts;
            var progress = Math.min((ts - start) / 900, 1);
            el.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }
        el.textContent = '0';
        requestAnimationFrame(step);
    });
}

// -------------------------------------------------------------- достъпност
// Размер на текста, висок контраст, тъмна тема и без анимации; запомнят се в localStorage.
function initAccessibility() {
    var key = 'praktikum-a11y';
    var root = document.documentElement;

    function load() {
        try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { return {}; }
    }

    function save(settings) {
        try { localStorage.setItem(key, JSON.stringify(settings)); } catch (e) { /* без хранилище настройките важат само за страницата */ }
    }

    function apply(settings) {
        ['text', 'contrast', 'theme', 'motion'].forEach(function (name) {
            if (settings[name]) {
                root.setAttribute('data-' + name, settings[name]);
            } else {
                root.removeAttribute('data-' + name);
            }
        });

        $('[data-a11y]').each(function () {
            var $button = $(this);
            var name = $button.data('a11y');
            var pressed = name === 'text'
                ? (settings.text || '') === ($button.data('value') || '')
                : settings[name] === $button.data('toggle');
            $button.attr('aria-pressed', pressed ? 'true' : 'false');
        });
    }

    var settings = load();
    apply(settings);

    $(document).on('click', '[data-a11y]', function () {
        var $button = $(this);
        var name = $button.data('a11y');
        if (name === 'text') {
            settings.text = $button.data('value') || '';
        } else {
            settings[name] = settings[name] === $button.data('toggle') ? '' : $button.data('toggle');
        }
        save(settings);
        apply(settings);
    });
}

// ------------------------------------------------------------ избор на език
// Във формата за вход и регистрация смяната на държавата превежда страницата веднага:
// изпраща малка форма към /Language/Set със същия антифалшификационен токен.
// Без JavaScript изборът се прилага при изпращане на самата форма.
function initLanguagePicker() {
    $('[data-lang-picker] input[name="Language"]').on('change', function () {
        var $form = $(this).closest('form');
        var token = $form.find('input[name="__RequestVerificationToken"]').val();
        $('<form method="post" action="/Language/Set" hidden></form>')
            .append($('<input type="hidden" name="language">').val(this.value))
            .append($('<input type="hidden" name="returnUrl">').val(location.pathname + location.search))
            .append($('<input type="hidden" name="__RequestVerificationToken">').val(token))
            .appendTo(document.body)
            .trigger('submit');
    });
}

// Потвърждение преди необратими действия: <form data-confirm="Текст на въпроса">.
$(document).on('submit', 'form[data-confirm]', function (event) {
    if (!window.confirm($(this).data('confirm'))) {
        event.preventDefault();
    }
});

// ---------------------------------------------------------------- чат
// Страницата на чата периодично пита сървъра за нови съобщения (polling на 3 секунди).
function initChat() {
    var $chat = $('#chat');
    if (!$chat.length) {
        return;
    }

    var pollUrl = $chat.data('poll-url');
    var sendUrl = $chat.data('send-url');
    var lastId = parseInt($chat.data('last-id'), 10) || 0;
    var $messages = $('#chat-messages');
    var $text = $('#chat-text');
    var $form = $('#chat-form');
    var $error = $('#chat-error');

    function scrollDown() {
        $messages.scrollTop($messages[0].scrollHeight);
    }

    function addMessage(message) {
        if (message.id <= lastId) {
            return;
        }

        lastId = message.id;
        $('#chat-empty').remove();

        var $bubble = $('<div class="bubble"></div>').toggleClass('is-mine', message.isMine);
        $bubble.append(document.createTextNode(message.text));   // textContent: без HTML (защита от XSS)
        $bubble.append($('<time></time>').text(message.sentOn));
        $messages.append($bubble);
        scrollDown();
    }

    function poll() {
        if (document.hidden) {
            return;
        }

        $.getJSON(pollUrl, { after: lastId }).done(function (items) {
            items.forEach(addMessage);
        });
    }

    $form.on('submit', function (event) {
        event.preventDefault();
        var text = $.trim($text.val());
        if (!text) {
            return;
        }

        $error.text('');
        var token = $form.find('input[name="__RequestVerificationToken"]').val();

        $.ajax({
            url: sendUrl,
            method: 'POST',
            data: { text: text, __RequestVerificationToken: token },
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        }).done(function (message) {
            $text.val('');
            addMessage(message);
        }).fail(function (xhr) {
            $error.text((xhr.responseJSON && xhr.responseJSON.error) || 'Съобщението не можа да бъде изпратено.');
        });
    });

    $text.on('keydown', function (event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            $form.trigger('submit');
        }
    });

    scrollDown();
    setInterval(poll, 3000);
}
