// Static English/Lithuanian pages share the same interaction code.
function t(text) {
  return document.documentElement.lang === 'en' ? (window.VOMEDA_EN?.[text] || text) : text;
}
// Components share native HTML semantics; no runtime framework is required.
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
function setMenuOpen(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.querySelector('[data-menu-label]').textContent = t(open ? 'Uždaryti' : 'Meniu');
  menu.querySelector('path').setAttribute('d', open ? 'M6 6l12 12M6 18 18 6' : 'M4 6h16M4 12h16M4 18h16');
}
function closeMenu(restoreFocus = false) {
  setMenuOpen(false);
  if (restoreFocus) menu.focus();
}
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  setMenuOpen(open);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) closeMenu(true);
});
nav.addEventListener('focusout', event => {
  // WebKit can clear focus on pointer-down before dispatching the link click.
  if (event.relatedTarget && !nav.contains(event.relatedTarget) && event.relatedTarget !== menu) closeMenu();
});
document.addEventListener('pointerdown', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
});
matchMedia('(min-width: 1001px)').addEventListener('change', () => closeMenu());
const sectionLinks = [...nav.querySelectorAll('a[href^="#"]')];
const pageSections = [...document.querySelectorAll('main > section[id]')];
function updateCurrentSection() {
  const readingLine = document.querySelector('.site-header').getBoundingClientRect().height + 40;
  const current = pageSections.filter(section => section.getBoundingClientRect().top <= readingLine).at(-1);
  sectionLinks.forEach(link => {
    if (link.hash === '#' + current?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
let sectionUpdatePending = false;
function scheduleSectionUpdate() {
  if (sectionUpdatePending) return;
  sectionUpdatePending = true;
  requestAnimationFrame(() => {sectionUpdatePending = false;updateCurrentSection()});
}
window.addEventListener('scroll', scheduleSectionUpdate, {passive:true});
window.addEventListener('resize', scheduleSectionUpdate);
window.addEventListener('load', scheduleSectionUpdate);
scheduleSectionUpdate();
const privacy = document.querySelector('#privacy');
const heroImage = document.querySelector('.hero-visual img');
if (heroImage) {
  function showHeroFallback() {
    heroImage.hidden = true;
    document.querySelector('.hero-image-fallback').hidden = false;
  }
  heroImage.addEventListener('error', showHeroFallback);
  if (heroImage.complete && heroImage.naturalWidth === 0) showHeroFallback();
}
let privacyTrigger;
document.querySelectorAll('[data-privacy]').forEach(button => button.addEventListener('click', () => {
  privacyTrigger = button;
  privacy.showModal();
}));
document.querySelector('[data-close-privacy]').addEventListener('click', () => privacy.close());
privacy.addEventListener('close', () => privacyTrigger?.focus());
document.querySelector('#year').textContent = new Date().getFullYear();
const form = document.querySelector('#inquiry');
const status = document.querySelector('#form-status');
form.noValidate = true;
const project = new URLSearchParams(location.search).get('project');
const projectMessages = new Map([
  ['palace', 'Sveiki, norėčiau pasiteirauti dėl panašaus darbo. Pavyzdys – arkinės rūmų durys Prancūzijoje.'],
  ['staircase', 'Sveiki, norėčiau pasiteirauti dėl panašaus darbo. Pavyzdys – lenkti juodojo-pelkinio ąžuolo laiptai.'],
  ['hallway', 'Sveiki, norėčiau pasiteirauti dėl panašaus darbo. Pavyzdys – koridoriaus durys ir medinių lamelių apdaila.'],
]);
const projectMessage = projectMessages.get(project);
if (projectMessage && !form.elements.message.value) {
  form.elements.message.value = t(projectMessage);
}
const fields = [...form.querySelectorAll('input, textarea')];
let submitted = false;
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
function fieldError(field) {
  const value = field.value.trim();
  if (field.name === 'consent') return field.checked ? '' : t('Patvirtinkite sutikimą naudoti duomenis atsakymui į užklausą.');
  if (!value) return {name:t('Įveskite savo vardą.'), contact:t('Nurodykite el. paštą arba telefono numerį.'), message:t('Trumpai aprašykite, ką norėtumėte pagaminti.')}[field.name];
  if (field.name === 'contact') {
    const email = isEmail(value);
    const phone = /^[+()\d\s.-]+$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15;
    if (!email && !phone) return t('Patikrinkite el. pašto adresą arba telefono numerį.');
  }
  return '';
}
function renderFieldError(field) {
  const error = fieldError(field);
  const element = document.getElementById(field.id + '-error');
  element.textContent = error;
  element.hidden = !error;
  field.setAttribute('aria-invalid', String(Boolean(error)));
  const descriptions = [field.name === 'contact' ? 'contact-hint' : '', error ? element.id : ''].filter(Boolean).join(' ');
  if (descriptions) field.setAttribute('aria-describedby', descriptions);
  else field.removeAttribute('aria-describedby');
  return error;
}
fields.forEach(field => field.addEventListener('input', () => {if (submitted) renderFieldError(field)}));
function announce(message, success = false) {
  status.replaceChildren();
  status.textContent = message;
  status.classList.toggle('success', success);
  status.focus();
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (form.getAttribute('aria-busy') === 'true') return;
  submitted = true;
  status.replaceChildren();
  status.classList.remove('success');
  const errors = fields.map(field => ({field, error:renderFieldError(field)})).filter(item => item.error);
  if (errors.length) {
    const heading = document.createElement('strong');
    heading.textContent = t('Patikrinkite užklausos duomenis');
    const list = document.createElement('ul');
    errors.forEach(({field, error}) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + field.id;
      link.textContent = error;
      item.append(link);list.append(item);
    });
    status.append(heading, list);status.focus();return;
  }
  // The public form URL is not a secret. An explicit empty override disables delivery for offline tests.
  const endpoint = window.VOMEDA_FORM_ENDPOINT ?? form.getAttribute('action');
  if (!endpoint) {
    announce(t('Užklausa neišsiųsta. Siuntimo sistema dar neprijungta. Susisiekite nurodytu telefonu.'));return;
  }
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;button.textContent = t('Siunčiama…');form.setAttribute('aria-busy', 'true');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const contact = form.elements.contact.value.trim();
    const payload = {name:form.elements.name.value.trim(),contact,message:form.elements.message.value.trim(),consent:form.elements.consent.checked};
    if (isEmail(contact)) payload.email = contact;
    const response = await fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, signal:controller.signal,
      body:JSON.stringify(payload)});
    if (response.status === 429) {
      announce(t('Per daug užklausų. Pabandykite po kelių minučių arba susisiekite telefonu ar el. paštu.'));return;
    }
    if (!response.ok) throw new Error('Delivery failed');
    form.reset();submitted = false;
    fields.forEach(field => {field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');document.getElementById(field.id + '-error').hidden = true});
    form.elements.contact.setAttribute('aria-describedby', 'contact-hint');
    announce(t('Užklausa išsiųsta. Dėkojame, kad susisiekėte.'), true);
  } catch {
    announce(t('Užklausos išsiųsti nepavyko. Jūsų įvesti duomenys liko formoje. Bandykite dar kartą arba susisiekite telefonu.'));
  } finally {
    clearTimeout(timeout);button.disabled = false;restoreSubmitButton(button);form.removeAttribute('aria-busy');
  }
});

// Country gallery: no project attribution is inferred from filenames.
const galleryDialog = document.querySelector('#gallery-dialog');
const galleryButtons = [...document.querySelectorAll('[data-gallery-image]')];
const galleryImage = document.querySelector('#gallery-large');
const galleryLoading = document.querySelector('#gallery-loading');
let activeGallery = galleryButtons;
const countryFilters = [...document.querySelectorAll('[data-country-filter]')];
function selectCountry(country) {
  countryFilters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.countryFilter === country)));
  document.querySelectorAll('.country-group').forEach(group => {group.hidden = group.id !== 'country-' + country});
}
countryFilters.forEach(button => button.addEventListener('click', () => {
  const country = button.dataset.countryFilter;
  if (button.getAttribute('aria-pressed') === 'true') return;
  const target = new URL(location.href);
  if (country === 'lithuania') target.searchParams.delete('country');
  else target.searchParams.set('country', country);
  history.pushState(history.state, '', target);
  selectCountry(country);
  updateLanguageLinks();
  scheduleSectionUpdate();
}));
document.body.classList.add('gallery-enabled');
function restoreCountryFromURL() {
  const country = new URLSearchParams(location.search).get('country');
  selectCountry(['lithuania','germany','france'].includes(country) ? country : 'lithuania');
}
restoreCountryFromURL();
window.addEventListener('popstate', () => {
  restoreCountryFromURL();
  updateLanguageLinks();
  scheduleSectionUpdate();
});
let galleryIndex = 0;
let galleryTrigger;
function showGalleryImage(index) {
  galleryIndex = (index + activeGallery.length) % activeGallery.length;
  const source = activeGallery[galleryIndex];
  document.querySelector("#gallery-title").textContent = source.dataset.countryLabel;
  document.querySelector('#gallery-error').hidden = true;
  galleryImage.hidden = true;
  galleryLoading.hidden = false;
  galleryImage.closest('figure').setAttribute('aria-busy', 'true');
  galleryImage.alt = source.dataset.alt;
  const thumbnail = source.querySelector('img');
  const ratio = Number(thumbnail.getAttribute('width')) / Number(thumbnail.getAttribute('height'));
  // Match the contained image's width and height limits, including phone pixel density.
  galleryImage.sizes = `(max-width: 600px) min(calc(100vw - 62px), ${64 * ratio}dvh), min(1158px, calc(100vw - 74px), ${68 * ratio}dvh)`;
  galleryImage.srcset = thumbnail.getAttribute('srcset');
  galleryImage.src = source.dataset.full;
  document.querySelector('#gallery-count').textContent = `${galleryIndex + 1} / ${activeGallery.length}`;
}
galleryButtons.forEach((button,index) => button.addEventListener('click', () => {
  galleryTrigger = button;
  activeGallery = galleryButtons.filter(photo => photo.dataset.country === button.dataset.country);
  showGalleryImage(activeGallery.indexOf(button));galleryDialog.showModal();
}));
function finishGalleryLoad(failed) {
  galleryLoading.hidden = true;
  galleryImage.hidden = failed;
  galleryImage.closest('figure').removeAttribute('aria-busy');
  document.querySelector('#gallery-error').hidden = !failed;
}
galleryImage.addEventListener('load', () => finishGalleryLoad(false));
galleryImage.addEventListener('error', () => finishGalleryLoad(true));
document.querySelector('.gallery-close').addEventListener('click', () => galleryDialog.close());
galleryDialog.addEventListener('close', () => galleryTrigger?.focus());
document.querySelector('[data-gallery-prev]').addEventListener('click', () => showGalleryImage(galleryIndex - 1));
document.querySelector('[data-gallery-next]').addEventListener('click', () => showGalleryImage(galleryIndex + 1));
galleryDialog.addEventListener('keydown', event => {
  if(event.key === 'ArrowRight'){event.preventDefault();showGalleryImage(galleryIndex + 1)}
  if(event.key === 'ArrowLeft'){event.preventDefault();showGalleryImage(galleryIndex - 1)}
});

function restoreSubmitButton(button) {
 const ns = 'http://www.w3.org/2000/svg';
 const icon = document.createElementNS(ns, 'svg');
 icon.setAttribute('class', 'ui-icon');icon.setAttribute('viewBox', '0 0 24 24');
 icon.setAttribute('width', '18');icon.setAttribute('height', '18');
 icon.setAttribute('fill', 'none');icon.setAttribute('stroke', 'currentColor');
 icon.setAttribute('stroke-width', '1.5');icon.setAttribute('aria-hidden', 'true');
 const path = document.createElementNS(ns, 'path');path.setAttribute('d', 'M4 12h16m-7-7 7 7-7 7');
 icon.append(path);button.replaceChildren(document.createTextNode(t('Gauti pasiūlymą') + ' '), icon);
}

function updateLanguageLinks() {
 const country = document.querySelector('[data-country-filter][aria-pressed="true"]')?.dataset.countryFilter;
 document.querySelectorAll('.language-link').forEach(link => {
  const target = new URL(link.hreflang === 'en' ? 'en.html' : 'index.html', location.href);
  if (country && country !== 'lithuania') target.searchParams.set('country', country);
  if (projectMessage) target.searchParams.set('project', project);
  target.hash = location.hash;
  link.href = target.href;
 });
}
updateLanguageLinks();
window.addEventListener('hashchange', () => {updateLanguageLinks();scheduleSectionUpdate()});

function setupLanguagePicker() {
  const picker = document.querySelector('#language-picker');
  const links = [...nav.querySelectorAll('.language-link')];
  const language = document.documentElement.lang;
  const preferenceKey = 'vomeda-language';
  const handoffKey = 'vomeda-enquiry-language-handoff';

  // Consume once. Only the intended page in this tab may restore the draft.
  try {
    const raw = sessionStorage.getItem(handoffKey);
    if (raw) {
      sessionStorage.removeItem(handoffKey);
      const draft = JSON.parse(raw);
      if (draft.target === location.href && draft.expires > Date.now()) {
        form.elements.name.value = draft.name;
        form.elements.contact.value = draft.contact;
        form.elements.consent.checked = draft.consent;
        if (typeof draft.message === 'string') form.elements.message.value = draft.message;
      }
    }
  } catch {
    // Ordinary navigation also works when storage is unavailable.
  }

  function rememberLanguage(value) {
    try {
      localStorage.setItem(preferenceKey, value);
    } catch {
      // The language links still work when browser storage is unavailable.
    }
  }

  links.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hreflang === language || form.getAttribute('aria-busy') === 'true') {
      event.preventDefault();
      return;
    }
    const {name, contact, message, consent} = form.elements;
    const defaultMessage = projectMessage ? t(projectMessage) : '';
    if (name.value || contact.value || consent.checked || message.value !== defaultMessage) {
      try {
        sessionStorage.setItem(handoffKey, JSON.stringify({
          target: link.href, expires: Date.now() + 60000,
          name: name.value, contact: contact.value, consent: consent.checked,
          message: message.value === defaultMessage ? null : message.value
        }));
      } catch {
        const warning = language === 'en'
          ? 'Switch languages and discard your unfinished enquiry?'
          : 'Pakeisti kalbą ir atsisakyti nebaigtos užklausos?';
        if (!window.confirm(warning)) {
          event.preventDefault();
          message.focus();
          return;
        }
      }
    }
    rememberLanguage(link.hreflang);
  }));

  // Only the neutral directory entrance needs a language decision.
  if (!location.pathname.endsWith('/')) return;

  let preferred;
  try {
    preferred = localStorage.getItem(preferenceKey);
  } catch {
    return;
  }

  if (preferred === 'lt' || preferred === 'en') {
    // Use the preference at the site entrance. Explicit language URLs stay shareable.
    if (preferred !== language) {
      location.replace(links.find(link => link.hreflang === preferred).href);
    }
    return;
  }

  if (typeof picker?.showModal !== 'function') return;

  picker.querySelectorAll('[data-language-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const choice = button.dataset.languageChoice;
      rememberLanguage(choice);
      picker.close();
      if (choice !== language) {
        location.assign(links.find(link => link.hreflang === choice).href);
      }
    });
  });

  picker.querySelector('[data-language-dismiss]').addEventListener('click', () => {
    rememberLanguage(language);
    picker.close();
  });
  picker.addEventListener('cancel', () => rememberLanguage(language));

  if (location.hash) {
    // Let the browser arrive at the linked section before the dialog takes focus.
    window.addEventListener('load', () => requestAnimationFrame(() => {
      if (!document.querySelector('dialog[open]')) picker.showModal();
    }), { once: true });
  } else {
    picker.showModal();
  }
}
setupLanguagePicker();

const cabinetToggle = document.querySelector('.cabinet-toggle');
if (cabinetToggle) {
  const overview = document.querySelector('#cabinet-view picture');
  const detail = document.querySelector('#cabinet-view .cabinet-detail');
  cabinetToggle.hidden = false;
  cabinetToggle.addEventListener('click', () => {
    const showDetail = cabinetToggle.getAttribute('aria-pressed') === 'false';
    overview.hidden = showDetail;
    detail.hidden = !showDetail;
    cabinetToggle.setAttribute('aria-pressed', String(showDetail));
  });
}
