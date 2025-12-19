document.addEventListener('DOMContentLoaded', () => {
	// Helper selectors we try to support across different HTML variants
	const itemAncestorSelectors = ['.cart-item', '.item', '.product', '.row'];

	function getTotalElement() {
		return document.querySelector('#total') || document.querySelector('#total-price') || document.querySelector('.total') || document.querySelector('.total-price');
	}

	function parsePrice(text) {
		if (text == null) return 0;
		const n = parseFloat(String(text).replace(/[^0-9.-]+/g, ''));
		return Number.isFinite(n) ? n : 0;
	}

	function findClosestItem(el) {
		if (!el) return null;
		for (const sel of itemAncestorSelectors) {
			const found = el.closest(sel);
			if (found) return found;
		}
		// fallback to nearest parent element (the direct parent node)
		return el.closest('div') || el.parentElement;
	}

	function findPriceElement(item) {
		return item.querySelector('.price') || item.querySelector('[data-price]');
	}

	function findQuantityElement(item) {
		return item.querySelector('.quantity') || item.querySelector('input[type="number"]') || item.querySelector('[data-quantity]');
	}

	function getItemPrice(item) {
		const pEl = findPriceElement(item);
		if (!pEl) return 0;
		const data = pEl.getAttribute && pEl.getAttribute('data-price');
		if (data != null) return parseFloat(data) || 0;
		return parsePrice(pEl.textContent || pEl.value);
	}

	function getItemQuantity(item) {
		const qEl = findQuantityElement(item);
		if (!qEl) return 0;
		if (qEl.tagName === 'INPUT' || qEl.tagName === 'TEXTAREA') {
			return Math.max(0, parseInt(qEl.value || '0', 10) || 0);
		}
		const data = qEl.getAttribute && qEl.getAttribute('data-quantity');
		if (data != null) return Math.max(0, parseInt(data, 10) || 0);
		return Math.max(0, parseInt(qEl.textContent || '0', 10) || 0);
	}

	function setItemQuantity(item, value) {
		const qEl = findQuantityElement(item);
		const v = Math.max(0, Math.floor(Number(value) || 0));
		if (!qEl) return;
		if (qEl.tagName === 'INPUT' || qEl.tagName === 'TEXTAREA') {
			qEl.value = v;
			qEl.dispatchEvent(new Event('change', { bubbles: true }));
			return;
		}
		if (qEl.getAttribute && qEl.getAttribute('data-quantity') != null) {
			qEl.setAttribute('data-quantity', String(v));
			return;
		}
		qEl.textContent = String(v);
	}

	function collectItems() {
		// Collect elements that contain a price and a quantity
		const candidates = Array.from(document.querySelectorAll('.price, [data-price]'));
		const items = new Set();
		for (const p of candidates) {
			const item = findClosestItem(p) || p.parentElement;
			if (item) items.add(item);
		}
		return Array.from(items);
	}

	function updateTotal() {
		const totalEl = getTotalElement();
		if (!totalEl) return;
		const items = collectItems();
		let total = 0;
		for (const item of items) {
			const price = getItemPrice(item);
			const qty = getItemQuantity(item);
			total += price * qty;
		}
		totalEl.textContent = `$${total.toFixed(2)}`;
	}

	// Event delegation for click actions (+, -, delete, like)
	document.body.addEventListener('click', (ev) => {
		const t = ev.target;
		// Find actionable element (in case the user clicked an icon inside a button)
		const actionEl = t.closest('button, .btn, .icon, [data-action], .plus, .minus, .delete, .like, .heart') || t;
		if (!actionEl) return;

		// Increase quantity
		if (actionEl.classList.contains('plus') || actionEl.getAttribute('data-action') === 'plus' || actionEl.textContent.trim() === '+') {
			const item = findClosestItem(actionEl);
			if (!item) return;
			const qty = getItemQuantity(item);
			setItemQuantity(item, qty + 1);
			updateTotal();
			return;
		}

		// Decrease quantity
		if (actionEl.classList.contains('minus') || actionEl.getAttribute('data-action') === 'minus' || actionEl.textContent.trim() === '-') {
			const item = findClosestItem(actionEl);
			if (!item) return;
			const qty = getItemQuantity(item);
			setItemQuantity(item, Math.max(0, qty - 1));
			updateTotal();
			return;
		}

		// Delete/remove
		if (actionEl.classList.contains('delete') || actionEl.classList.contains('remove') || actionEl.getAttribute('data-action') === 'delete') {
			const item = findClosestItem(actionEl);
			if (!item) return;
			item.remove();
			updateTotal();
			return;
		}

		// Like / heart toggle
		if (actionEl.classList.contains('like') || actionEl.classList.contains('heart') || actionEl.getAttribute('data-action') === 'like') {
			const liked = actionEl.classList.toggle('liked');
			// set visual color if not controlled by CSS
			if (liked) actionEl.style.color = actionEl.style.color || 'red';
			else actionEl.style.color = '';
			return;
		}
	});

	// Also listen to changes on quantity inputs to update total
	document.body.addEventListener('change', (ev) => {
		const t = ev.target;
		if (!t) return;
		if (t.matches('input[type="number"]') || t.classList.contains('quantity') || t.getAttribute('data-quantity') != null) {
			updateTotal();
		}
	});

	// Initial total calculation
	updateTotal();
});

