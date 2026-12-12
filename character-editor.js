(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const creator = $("creator");
  const identity = creator?.querySelector('.tab[data-t="Identidad"]');
  const lore = creator?.querySelector('.tab[data-t="Lore"]');
  const roleSelect = $("rol");
  if (!creator || !identity || !lore || !roleSelect || typeof window.readForm !== "function" || typeof window.writeForm !== "function") return;

  const builtInRoles = Array.from(roleSelect.options).map((option) => option.value);
  const fixedFields = [
    { key: "personalityNotes", en: "Personality notes", es: "Notas de personalidad", group: "inner" },
    { key: "traumas", en: "Traumas and painful experiences", es: "Traumas y experiencias dolorosas", group: "inner" },
    { key: "fears", en: "Fears and phobias", es: "Miedos y fobias", group: "inner" },
    { key: "motivations", en: "Motivations", es: "Motivaciones", group: "inner" },
    { key: "deathsCaused", en: "Deaths caused", es: "Muertes que ha causado", group: "stakes" },
    { key: "relationships", en: "Relationships and bonds", es: "Relaciones y vÃ­nculos", group: "stakes" },
    { key: "characterArc", en: "Character arc", es: "Arco del personaje", group: "stakes" },
    { key: "strengths", en: "Strengths", es: "Fortalezas", group: "traits" },
    { key: "weaknesses", en: "Weaknesses", es: "Debilidades", group: "traits" }
  ];
  const copy = {
    en: {
      roleDetails: "Custom roles for this project", roleName: "New role", addRole: "+ Add role", noRoles: "No custom roles yet.", remove: "Remove",
      personality: "Personality and inner life", stakes: "History and relationships", traits: "Strengths and weaknesses", custom: "Custom lore fields",
      customHint: "Add fields that fit this character or project.", fieldName: "New field name", addField: "+ Add field", noFields: "No custom fields yet.",
      history: "History", secret: "Secrets", objective: "Current objective", customField: "Custom lore field"
    },
    es: {
      roleDetails: "Roles personalizados para este proyecto", roleName: "Nuevo rol", addRole: "+ AÃ±adir rol", noRoles: "AÃºn no hay roles personalizados.", remove: "Quitar",
      personality: "Personalidad y mundo interior", stakes: "Historia y relaciones", traits: "Fortalezas y debilidades", custom: "Campos de lore personalizados",
      customHint: "AÃ±ade campos que encajen con este personaje o proyecto.", fieldName: "Nombre del nuevo campo", addField: "+ AÃ±adir campo", noFields: "AÃºn no hay campos personalizados.",
      history: "Historia", secret: "Secretos", objective: "Objetivo actual", customField: "Campo de lore personalizado"
    }
  };

  let pendingRoles = [];
  let pendingFields = [];
  const lang = () => document.documentElement.lang === "es" ? "es" : "en";
  const t = (key) => copy[lang()][key];
  const project = () => Array.isArray(window.projs) && window.curP != null
    ? window.projs.find((item) => String(item.id) === String(window.curP)) || null
    : null;
  const config = () => {
    const current = project();
    if (!current) return null;
    current.cfg = current.cfg || {};
    return current.cfg;
  };
  const normalizeNames = (values) => Array.from(new Set((Array.isArray(values) ? values : [])
    .filter((value) => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean)));
  const roles = () => normalizeNames(config()?.characterRoles || pendingRoles);
  const fields = () => (config()?.characterLoreFields || pendingFields)
    .filter((item) => item && typeof item.id === "string" && typeof item.label === "string" && item.label.trim())
    .map((item) => ({ id: item.id, label: item.label.trim() }));

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function localizedText(en, es) {
    return lang() === "es" ? es : en;
  }

  function details(titleKey, className) {
    const node = el("details", null, "ce-section " + (className || ""));
    const summary = el("summary", t(titleKey));
    node.appendChild(summary);
    return node;
  }

  const rolePanel = details("roleDetails", "ce-role-panel");
  const roleForm = el("div", null, "ce-inline-form");
  const roleInput = el("input");
  roleInput.type = "text";
  roleInput.maxLength = 48;
  roleInput.placeholder = t("roleName");
  roleInput.setAttribute("aria-label", t("roleName"));
  const roleAdd = el("button", t("addRole"), "btn");
  roleAdd.type = "button";
  roleForm.append(roleInput, roleAdd);
  const roleList = el("div", null, "ce-list");
  rolePanel.append(roleForm, roleList);
  roleSelect.closest(".row")?.insertAdjacentElement("afterend", rolePanel);

  const loreGroups = {
    inner: details("personality", "ce-section"),
    stakes: details("stakes", "ce-section"),
    traits: details("traits", "ce-section")
  };
  loreGroups.inner.open = true;
  fixedFields.forEach((field) => {
    const wrap = el("div", null, "ce-field");
    const label = el("label", localizedText(field.en, field.es));
    const input = el("textarea");
    input.dataset.ceField = field.key;
    input.rows = 3;
    input.maxLength = 10000;
    label.htmlFor = "ce-" + field.key;
    input.id = label.htmlFor;
    wrap.append(label, input);
    loreGroups[field.group].appendChild(wrap);
  });
  Object.values(loreGroups).forEach((group) => lore.appendChild(group));

  const customPanel = details("custom", "ce-section ce-custom-panel");
  const customHint = el("p", t("customHint"), "ce-hint");
  const customForm = el("div", null, "ce-inline-form");
  const customInput = el("input");
  customInput.type = "text";
  customInput.maxLength = 64;
  customInput.placeholder = t("fieldName");
  customInput.setAttribute("aria-label", t("fieldName"));
  const customAdd = el("button", t("addField"), "btn");
  customAdd.type = "button";
  customForm.append(customInput, customAdd);
  const customList = el("div", null, "ce-list");
  const customValues = el("div", null, "ce-custom-values");
  customPanel.append(customHint, customForm, customList, customValues);
  lore.appendChild(customPanel);

  function redrawRoles(selectedValue) {
    const selected = selectedValue == null ? roleSelect.value : selectedValue;
    const custom = roles();
    const available = Array.from(new Set(builtInRoles.concat(custom)));
    if (selected && !available.includes(selected)) available.push(selected);
    roleSelect.replaceChildren(...available.map((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      return option;
    }));
    if (selected) roleSelect.value = selected;
    roleList.replaceChildren();
    if (!custom.length) roleList.appendChild(el("small", t("noRoles"), "ce-hint"));
    custom.forEach((name) => {
      const row = el("div", null, "ce-list-row");
      row.appendChild(el("span", name));
      const remove = el("button", t("remove"), "btn ce-remove");
      remove.type = "button";
      remove.addEventListener("click", () => {
        setRoles(roles().filter((role) => role !== name));
        // Keep old character values selectable even after a role is removed.
        redrawRoles(roleSelect.value);
      });
      row.appendChild(remove);
      roleList.appendChild(row);
    });
  }

  function setRoles(values) {
    const clean = normalizeNames(values);
    const current = config();
    if (current) current.characterRoles = clean;
    else pendingRoles = clean;
  }

  function setFields(values) {
    const current = config();
    const clean = values.map((item) => ({ id: item.id, label: item.label.trim() })).filter((item) => item.label);
    if (current) current.characterLoreFields = clean;
    else pendingFields = clean;
  }

  function customValueInputs() {
    const values = {};
    customValues.querySelectorAll("[data-ce-custom]").forEach((input) => {
      values[input.dataset.ceCustom] = input.value;
    });
    return values;
  }

  function redrawCustomFields(values) {
    const defs = fields();
    customList.replaceChildren();
    if (!defs.length) customList.appendChild(el("small", t("noFields"), "ce-hint"));
    defs.forEach((field) => {
      const row = el("div", null, "ce-list-row");
      row.appendChild(el("span", field.label));
      const remove = el("button", t("remove"), "btn ce-remove");
      remove.type = "button";
      remove.addEventListener("click", () => {
        const saved = customValueInputs();
        setFields(fields().filter((item) => item.id !== field.id));
        redrawCustomFields(saved);
      });
      row.appendChild(remove);
      customList.appendChild(row);
    });
    customValues.replaceChildren();
    defs.forEach((field) => {
      const wrap = el("div", null, "ce-field");
      const label = el("label", field.label);
      const input = el("textarea");
      input.rows = 3;
      input.maxLength = 10000;
      input.id = "ce-custom-" + field.id;
      input.dataset.ceCustom = field.id;
      label.htmlFor = input.id;
      if (values && Object.prototype.hasOwnProperty.call(values, field.id)) input.value = values[field.id] || "";
      wrap.append(label, input);
      customValues.appendChild(wrap);
    });
  }

  roleAdd.addEventListener("click", () => {
    const name = roleInput.value.trim();
    if (!name) return;
    setRoles(roles().concat(name));
    roleInput.value = "";
    redrawRoles(name);
    roleSelect.value = name;
  });
  roleInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); roleAdd.click(); }
  });

  customAdd.addEventListener("click", () => {
    const label = customInput.value.trim();
    if (!label) return;
    const id = "field_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    setFields(fields().concat({ id, label }));
    customInput.value = "";
    redrawCustomFields(customValueInputs());
  });
  customInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); customAdd.click(); }
  });

  const originalReadForm = window.readForm;
  window.readForm = function () {
    const character = originalReadForm.apply(this, arguments);
    const prior = character.loreDetails && typeof character.loreDetails === "object" ? character.loreDetails : {};
    const details = Object.assign({}, prior);
    creator.querySelectorAll("[data-ce-field]").forEach((input) => { details[input.dataset.ceField] = input.value; });
    details.custom = Object.assign({}, prior.custom && typeof prior.custom === "object" ? prior.custom : {}, customValueInputs());
    character.loreDetails = details;
    return character;
  };

  const originalWriteForm = window.writeForm;
  window.writeForm = function (character) {
    originalWriteForm.apply(this, arguments);
    const details = character && character.loreDetails && typeof character.loreDetails === "object" ? character.loreDetails : {};
    creator.querySelectorAll("[data-ce-field]").forEach((input) => { input.value = typeof details[input.dataset.ceField] === "string" ? details[input.dataset.ceField] : ""; });
    redrawRoles(roleSelect.value);
    redrawCustomFields(details.custom && typeof details.custom === "object" ? details.custom : {});
  };

  const saveButton = $("save");
  if (saveButton && typeof saveButton.onclick === "function") {
    const originalSave = saveButton.onclick;
    saveButton.onclick = function (event) {
      const roleSnapshot = roles();
      const fieldSnapshot = fields();
      const result = originalSave.call(this, event);
      const current = project();
      if (current) {
        current.cfg = current.cfg || {};
        current.cfg.characterRoles = roleSnapshot;
        current.cfg.characterLoreFields = fieldSnapshot;
        if (typeof window.saveProj === "function") window.saveProj(current, true);
      }
      return result;
    };
  }

  function refreshLanguage() {
    const update = (node, en, es) => {
      if (!node) return;
      const value = localizedText(en, es);
      if (node instanceof HTMLInputElement) node.placeholder = value;
      else node.textContent = value;
    };
    update(rolePanel.querySelector("summary"), copy.en.roleDetails, copy.es.roleDetails);
    update(roleInput, copy.en.roleName, copy.es.roleName);
    roleInput.setAttribute("aria-label", t("roleName"));
    update(roleAdd, copy.en.addRole, copy.es.addRole);
    update(loreGroups.inner.querySelector("summary"), copy.en.personality, copy.es.personality);
    update(loreGroups.stakes.querySelector("summary"), copy.en.stakes, copy.es.stakes);
    update(loreGroups.traits.querySelector("summary"), copy.en.traits, copy.es.traits);
    update(customPanel.querySelector("summary"), copy.en.custom, copy.es.custom);
    update(customHint, copy.en.customHint, copy.es.customHint);
    update(customInput, copy.en.fieldName, copy.es.fieldName);
    customInput.setAttribute("aria-label", t("fieldName"));
    update(customAdd, copy.en.addField, copy.es.addField);
    fixedFields.forEach((field) => { const label = creator.querySelector('label[for="ce-' + field.key + '"]'); if (label) update(label, field.en, field.es); });
    redrawRoles(roleSelect.value);
    redrawCustomFields(customValueInputs());
  }

  const style = document.createElement("style");
  style.textContent = ".ce-section{margin-top:12px;border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:color-mix(in srgb,var(--panel) 78%,transparent)}.ce-section>summary{cursor:pointer;color:var(--brass);font-weight:600}.ce-section[open]>summary{margin-bottom:10px}.ce-field{margin:8px 0}.ce-field label{display:block;margin-bottom:4px}.ce-field textarea{width:100%;resize:vertical}.ce-inline-form{display:flex;gap:8px;margin:10px 0}.ce-inline-form input{flex:1;min-width:0}.ce-list{display:grid;gap:6px}.ce-list-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:5px 8px;border:1px solid var(--line);border-radius:6px}.ce-remove{padding:3px 9px;flex:0 0 auto}.ce-hint{display:block;color:var(--mute);margin:6px 0}.ce-custom-values{margin-top:12px}@media(max-width:600px){.ce-inline-form{flex-wrap:wrap}.ce-inline-form .btn{flex:0 0 auto}}";
  document.head.appendChild(style);

  redrawRoles(roleSelect.value);
  redrawCustomFields({});
  window.addEventListener("cronotinta:languagechange", refreshLanguage);
})();

