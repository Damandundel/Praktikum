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

    // Плавно появяване на секции при превъртане. Скриват се едва тук, за да са видими и без скрипта.
    if (!prefersReducedMotion()) {
        onFirstView('.reveal',
            function (item) { item.classList.add('is-waiting'); },
            function (item) { item.classList.remove('is-waiting'); });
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

// Извиква prepare веднага, а show – веднъж, когато елементът се покаже на екрана.
function onFirstView(selector, prepare, show) {
    if (!('IntersectionObserver' in window)) {
        return;
    }
    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                observer.unobserve(entry.target);
                show(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -15% 0px' });
    document.querySelectorAll(selector).forEach(function (item) {
        prepare(item);
        observer.observe(item);
    });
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
    document.querySelectorAll('.card-grid, .action-grid, .people-grid, .notif-list, .assignment-list').forEach(function (grid) {
        Array.prototype.forEach.call(grid.children, function (child, index) {
            index = Math.min(index, 8); // дългите списъци не чакат
            child.style.setProperty('--i', index);
            var stamp = child.querySelector('.deadline-stamp');
            if (stamp) {
                stamp.style.setProperty('--i', index);
            }
        });
    });

    // Лентата с роли на телефон: линията следва плъзгането, а с Tab и стрелките се стига до нея,
    // само когато наистина се плъзга (на широк екран е обикновена мрежа).
    var rail = document.querySelector('.feature-grid');
    if (rail) {
        var updateRail = function () {
            var max = rail.scrollWidth - rail.clientWidth;
            if (max > 1) {
                rail.setAttribute('tabindex', '0');
            } else {
                rail.removeAttribute('tabindex');
            }
            rail.nextElementSibling.style.setProperty('--p', max > 1 ? rail.scrollLeft / max : 0);
        };
        rail.addEventListener('scroll', updateRail, { passive: true });
        window.addEventListener('resize', updateRail);
        updateRail();
    }

    // Числата в справките броят до стойността си, когато се покажат. Крайната стойност се връща
    // дословно, затова форматът (4.75, 120.5 или „-“) остава както го е дал сървърът.
    if (!prefersReducedMotion()) {
        onFirstView('.stat-value', function () { }, function (el) {
            var text = el.textContent.trim();
            if (!/^\d+(\.\d+)?$/.test(text)) {
                return;
            }
            var decimals = (text.split('.')[1] || '').length;
            var start = null;
            function step(ts) {
                start = start || ts;
                var progress = Math.min((ts - start) / 900, 1);
                el.textContent = progress < 1 ? (text * (1 - Math.pow(1 - progress, 3))).toFixed(decimals) : text;
                if (progress < 1) {
                    requestAnimationFrame(step);
                }
            }
            requestAnimationFrame(step);
        });
    }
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
