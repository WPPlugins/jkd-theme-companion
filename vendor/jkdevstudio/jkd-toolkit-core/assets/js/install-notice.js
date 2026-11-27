/**
 * Companion install notice - remember the close.
 *
 * WordPress's own close button (`is-dismissible`) only hides the notice on this
 * page. This posts the close to admin-ajax so the notice stays away for this
 * user. The action and nonce ride on the notice's data attributes, so the
 * script stays static (no inline JS).
 */
(function () {
	'use strict';

	var notice = document.getElementById('jkd-toolkit-install-notice');
	if (!notice || !window.ajaxurl) {
		return;
	}

	notice.addEventListener('click', function (e) {
		if (!e.target.closest || !e.target.closest('.notice-dismiss')) {
			return;
		}
		var body = new FormData();
		body.append('action', notice.getAttribute('data-action') || '');
		body.append('_wpnonce', notice.getAttribute('data-nonce') || '');
		try {
			fetch(window.ajaxurl, { method: 'POST', body: body, credentials: 'same-origin', keepalive: true });
		} catch (x) {
			/* best-effort: the notice is already hidden on this page */
		}
	});
})();
