// Builds the start page from the list in links.js, and runs the search box.

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function makeLink(link, className) {
  const a = make('a', className, link.name);
  a.href = link.url;
  return a;
}

function buildTopMenus(menus) {
  const bar = document.getElementById('top-menus');
  menus.forEach((entry, index) => {
    const item = make('li', 'nav-item');
    if (!entry.links) {
      item.append(makeLink({ name: entry.menu, url: entry.url }, 'nav-link'));
    } else {
      item.classList.add('dropdown');
      const toggle = makeLink({ name: entry.menu, url: '#' }, 'nav-link dropdown-toggle');
      toggle.id = 'menu-' + index;
      toggle.setAttribute('role', 'button');
      toggle.setAttribute('data-bs-toggle', 'dropdown');
      toggle.setAttribute('aria-expanded', 'false');

      const list = make('div', 'dropdown-menu');
      // The last menus open leftwards so that they stay on the screen
      if (index >= menus.length - 2) list.classList.add('dropdown-menu-end');
      list.setAttribute('aria-labelledby', toggle.id);
      list.append(...entry.links.map(link => makeLink(link, 'dropdown-item')));
      item.append(toggle, list);
    }
    bar.append(item);
  });
}

function buildLogos(logos) {
  const grid = document.getElementById('logos');
  for (let i = 0; i < logos.length; i += 4) {
    const group = make('div', 'logo-group');
    logos.slice(i, i + 4).forEach(link => {
      const a = makeLink(link, 'logo');
      if (link.logo) {
        const img = make('img');
        img.src = link.logo;
        img.alt = link.name;
        img.title = link.name;
        a.replaceChildren(img);
      }
      group.append(a);
    });
    grid.append(group);
  }
}

function buildBottomMenus(menus) {
  const area = document.getElementById('bottom-menus');
  const closeAll = () => area.querySelectorAll('.open').forEach(menu => {
    menu.classList.remove('open');
    menu.firstElementChild.setAttribute('aria-expanded', 'false');
  });

  menus.forEach(entry => {
    const menu = make('div', 'dropup');
    const button = make('button', 'dropbtn', entry.menu);
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    const list = make('div', 'dropup-content');
    list.append(...entry.links.map(link => makeLink(link, 'dropdown-item')));
    menu.append(button, list);
    area.append(menu);

    const open = () => {
      closeAll();
      menu.classList.add('open');
      button.setAttribute('aria-expanded', 'true');
      // Slide the menu left if it would run off the right edge
      list.style.left = '0';
      const over = list.getBoundingClientRect().right - document.documentElement.clientWidth + 8;
      if (over > 0) list.style.left = -over + 'px';
    };

    // A mouse opens the menu by pointing; touch and keyboard open it by pressing
    menu.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') open(); });
    menu.addEventListener('pointerleave', event => { if (event.pointerType === 'mouse') closeAll(); });
    let usedMouse = false;
    button.addEventListener('pointerdown', event => { usedMouse = event.pointerType === 'mouse'; });
    button.addEventListener('click', event => {
      const byMouse = usedMouse && event.detail > 0;
      if (byMouse || !menu.classList.contains('open')) open(); else closeAll();
    });

    // Close the menu when the keyboard moves on to something outside it
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) closeAll();
    });
  });

  document.addEventListener('click', event => { if (!event.target.closest('.dropup')) closeAll(); });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    // Go back to the button, because the link in use is about to disappear
    const menu = document.activeElement.closest('.dropup.open');
    if (menu) menu.firstElementChild.focus();
    closeAll();
  });
}

function setUpSearch(links) {
  const box = document.getElementById('search');
  const results = document.getElementById('results');
  const page = document.getElementById('page');

  const everything = [
    ...links.topMenus.flatMap(entry => entry.links
      ? entry.links.map(link => ({ ...link, where: entry.menu }))
      : [{ name: entry.menu, url: entry.url, where: 'Top bar' }]),
    ...links.logos.map(link => ({ ...link, where: 'Logos' })),
    ...links.bottomMenus.flatMap(entry => entry.links.map(link => ({ ...link, where: entry.menu }))),
  ];

  function update() {
    const words = box.value.toLowerCase().split(/\s+/).filter(Boolean);
    const searching = words.length > 0;
    page.hidden = searching;
    results.hidden = !searching;
    results.replaceChildren();
    if (!searching) return;

    // Every word must be in the link's name, menu or address. Name matches come first.
    const inName = link => words.every(word => link.name.toLowerCase().includes(word));
    const matches = everything
      .filter(link => {
        const text = `${link.name} ${link.where} ${link.url}`.toLowerCase();
        return words.every(word => text.includes(word));
      })
      .sort((a, b) => inName(b) - inName(a));

    if (!matches.length) {
      results.append(make('div', 'list-group-item', 'No links match.'));
      return;
    }
    matches.forEach(link => {
      const a = makeLink({ name: '', url: link.url }, 'list-group-item list-group-item-action');
      a.append(make('span', '', link.name), make('span', 'where', link.where));
      results.append(a);
    });
  }

  box.addEventListener('input', update);
  box.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      const first = results.querySelector('a');
      if (first) first.click();
    } else if (event.key === 'Escape') {
      box.value = '';
      update();
    }
  });

  // Press / anywhere to jump to the search box
  document.addEventListener('keydown', event => {
    if (event.key === '/' && document.activeElement !== box) {
      event.preventDefault();
      box.focus();
    }
  });

  // Browsers can restore the old search text when you come back to the page
  window.addEventListener('pageshow', update);
}

// Looks for mistakes in links.js that the browser doesn't report itself, such as
// a misspelled "url". Returns what is wrong, or nothing if the list is fine.
function findMistake(links) {
  const isText = value => typeof value === 'string' && value !== '';

  const checkLinks = (list, where) => {
    if (!Array.isArray(list)) return `${where} has no "links" list.`;
    for (const link of list) {
      if (!link) return `${where} has an extra comma.`;
      if (!isText(link.name)) return `${where} has a link with no "name".`;
      if (!isText(link.url)) return `${where} has no "url" for "${link.name}".`;
    }
  };

  for (const part of ['topMenus', 'logos', 'bottomMenus']) {
    if (!Array.isArray(links[part])) return `The "${part}" list is missing.`;
  }
  for (const part of ['topMenus', 'bottomMenus']) {
    for (const entry of links[part]) {
      if (!entry) return `The "${part}" list has an extra comma.`;
      if (!isText(entry.menu)) return `An entry in "${part}" has no "menu" name.`;
      // A top menu can be a plain link instead of a list
      if (part === 'topMenus' && !entry.links && isText(entry.url)) continue;
      const mistake = checkLinks(entry.links, `The "${entry.menu}" menu`);
      if (mistake) return mistake;
    }
  }
  return checkLinks(links.logos, 'The "logos" list');
}

const mistake = typeof LINKS === 'undefined' ? null : findMistake(LINKS);

if (typeof LINKS === 'undefined' || mistake) {
  const problem = document.getElementById('problem');
  if (mistake) problem.textContent = `The links can't be shown because links.js has a mistake. ${mistake} Fix that, or undo the last change to the file, to bring them back.`;
  problem.hidden = false;
} else {
  buildTopMenus(LINKS.topMenus);
  buildLogos(LINKS.logos);
  buildBottomMenus(LINKS.bottomMenus);
  setUpSearch(LINKS);
}
