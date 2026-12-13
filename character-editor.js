(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const creator = $("creator");
  const identity = creator && creator.querySelector('.tab[data-t="Identidad"]');
  const lore = creator && creator.querySelector('.tab[data-t="Lore"]');
  const roleSelect = $("rol");
  if (!creator || !identity || !lore || !roleSelect ||
      typeof window.readForm !== "function" ||
      typeof window.writeForm !== "function") return;

  const builtInRoles = Array.from(roleSelect.options, (option) => option.value);
  const fixedFields = [
    { key: "personality", en: "Personality", es: "Personalidad", group: "inner" },
    { key: "traumas", en: "Traumas and painful experiences", es: "Traumas y experiencias dolorosas", group: "inner" },
    { key: "fears", en: "Fears and phobias", es: "Miedos y fobias", group: "inner" },
    { key: "motivations", en: "Motivations", es: "Motivaciones", group: "inner" },
    { key: "history", en: "History", es: "Historia", group: "past" },
    { key: "deathsCaused", en: "Deaths caused", es: "Muertes que ha causado", group: "past" },
    { key: "relationships", en: "Relationships and bonds", es: "Relaciones y vínculos", group: "past" },
    { key: "secrets", en: "Secrets", es: "Secretos", group: "past" },
    { key: "characterArc", en: "Character arc", es: "Arco del personaje", group: "past" },
    { key: "strengths", en: "Strengths", es: "Fortalezas", group: "traits" },
    { key: "weaknesses", en: "Weaknesses", es: "Debilidades", group: "traits" }
  ];
  const copy = {
    en: {
      roles: "Custom roles for this project", roleName: "New role", addRole: "+ Add role",
      noRoles: "No custom roles yet.", remove: "Remove",
      inner: "Personality and inner life", past: "History and relationships",
      traits: "Strengths and weaknesses", custom: "Custom lore fields",
      customHint: "Add fields that fit this character or project.",
      fieldName: "New field name", addField: "+ Add field",
      noFields: "No custom fields yet."
    },
    es: {
      roles: "Roles personalizados para este proyecto", roleName: "Nuevo rol", addRole: "+ Añadir rol",
      noRoles: "Aún no hay roles personalizados.", remove: "Quitar",
      inner: "Personalidad y mundo interior", past: "Historia y relaciones",
      traits: "Fortalezas y debilidades", custom: "Campos de lore personalizados",
      customHint: "Añade campos que encajen con este personaje o proyecto.",
      fieldName: "Nombre del nuevo campo", addField: "+ Añadir campo",
      noFields: "Aún no hay campos personalizados."
    }
  };

  let pendingRoles = [];
  let pendingFields = [];
  const language = () => document.documentElement.lang === "es" ? "es" : "en";
  const t = (key) => copy[language()][key];
  const project = () => Array.isArray(window.projs) && window.curP != null
    ? window.projs.find((item) => String(item.id) === String(window.curP)) || null
    : null;
  const config = () => {
    const current = project();
    if (!current) return null;
    current.cfg = current.cfg && typeof current.cfg === "object" ? current.cfg : {};
    return current.cfg;
  };
  const cleanNames = (values) => Array.from(new Set(
    (Array.isArray(values) ? values : [])
      .filter((value) => typeof value === "string")
      .map((value) => value.trim())
      .filter(Boolean)
  ));
  const roles = () => cleanNames(config()?.characterRoles || pendingRoles);
  const fields = () => {
    const configured = config()?.characterLoreFields || pendingFields;
    return (Array.isArray(configured) ? configured : [])
      .filter((item) => item && typeof item.id === "string" &&
        typeof item.label === "string" && item.label.trim())
      .map((item) => ({ id: item.id, label: item.label.trim() }));
  };
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const accordion = (key, className) => {
    const section = node("details", null, "ce-section " + (className || ""));
    section.appendChild(node("summary", t(key)));
    return section;
  };

  const rolePanel = accordion("roles", "ce-role-panel");
  const roleForm = node("div", null, "ce-inline-form");
  const roleInput = node("input");
  roleInput.type = "text";
  roleInput.maxLength = 48;
  roleInput.placeholder = t("roleName");
  roleInput.setAttribute("aria-label", t("roleName"));
  const roleAdd = node("button", t("addRole"), "btn");
  roleAdd.type = "button";
  roleForm.append(roleInput, roleAdd);
  const roleList = node("div", null, "ce-list");
  rolePanel.append(roleForm, roleList);
  const roleRow = roleSelect.closest(".row");
  if (roleRow) roleRow.insertAdjacentElement("afterend", rolePanel);
  else identity.appendChild(rolePanel);

  const groups = {
    inner: accordion("inner", "ce-section"),
    past: accordion("past", "ce-section"),
    traits: accordion("traits", "ce-section")
  };
  groups.inner.open = true;
  fixedFields.forEach((field) => {
    const wrap = node("div", null, "ce-field");
    const label = node("label", field[language()] || field.en);
    const input = node("textarea");
    input.dataset.ceField = field.key;
    input.rows = 3;
    input.maxLength = 10000;
    input.id = "ce-" + field.key;
    label.htmlFor = input.id;
    wrap.append(label, input);
    groups[field.group].appendChild(wrap);
  });
  Object.values(groups).forEach((group) => lore.appendChild(group));

  const customPanel = accordion("custom", "ce-section ce-custom-panel");
  const customHint = node("p", t("customHint"), "ce-hint");
  const customForm = node("div", null, "ce-inline-form");
  const customInput = node("input");
  customInput.type = "text";
  customInput.maxLength = 64;
  customInput.placeholder = t("fieldName");
  customInput.setAttribute("aria-label", t("fieldName"));
  const customAdd = node("button", t("addField"), "btn");
  customAdd.type = "button";
  customForm.append(customInput, customAdd);
  const customList = node("div", null, "ce-list");
  const customValues = node("div", null, "ce-custom-values");
  customPanel.append(customHint, customForm, customList, customValues);
  lore.appendChild(customPanel);

  function setRoles(values) {
    const clean = cleanNames(values);
    const cfg = config();
    if (cfg) cfg.characterRoles = clean;
    else pendingRoles = clean;
  }
  function setFields(values) {
    const clean = values
      .filter((field) => field && typeof field.id === "string")
      .map((field) => ({ id: field.id, label: String(field.label || "").trim() }))
      .filter((field) => field.label);
    const cfg = config();
    if (cfg) cfg.characterLoreFields = clean;
    else pendingFields = clean;
  }
  function currentCustomValues() {
    const values = {};
    customValues.querySelectorAll("[data-ce-custom]").forEach((input) => {
      values[input.dataset.ceCustom] = input.value;
    });
    return values;
  }
  function drawRoles(selectedValue) {
    const selected = selectedValue == null ? roleSelect.value : selectedValue;
    const custom = roles();
    const available = Array.from(new Set(builtInRoles.concat(custom)));
    if (selected && !available.includes(selected)) available.push(selected);
    roleSelect.replaceChildren(...available.map((value) => {
      const option = node("option", value);
      option.value = value;
      return option;
    }));
    if (selected != null) roleSelect.value = selected;
    roleList.replaceChildren();
    if (!custom.length) roleList.appendChild(node("small", t("noRoles"), "ce-hint"));
    custom.forEach((name) => {
      const row = node("div", null, "ce-list-row");
      row.appendChild(node("span", name));
      const remove = node("button", t("remove"), "btn ce-remove");
      remove.type = "button";
      remove.addEventListener("click", () => {
        const selectedRole = roleSelect.value;
        setRoles(roles().filter((role) => role !== name));
        drawRoles(selectedRole);
      });
      row.appendChild(remove);
      roleList.appendChild(row);
    });
  }
  function drawCustomFields(values) {
    const defs = fields();
    customList.replaceChildren();
    if (!defs.length) customList.appendChild(node("small", t("noFields"), "ce-hint"));
    defs.forEach((field) => {
      const row = node("div", null, "ce-list-row");
      row.appendChild(node("span", field.label));
      const remove = node("button", t("remove"), "btn ce-remove");
      remove.type = "button";
      remove.addEventListener("click", () => {
        const saved = currentCustomValues();
        setFields(fields().filter((item) => item.id !== field.id));
        drawCustomFields(saved);
      });
      row.appendChild(remove);
      customList.appendChild(row);
    });
    customValues.replaceChildren();
    defs.forEach((field) => {
      const wrap = node("div", null, "ce-field");
      const label = node("label", field.label);
      const input = node("textarea");
      input.rows = 3;
      input.maxLength = 10000;
      input.id = "ce-custom-" + field.id;
      input.dataset.ceCustom = field.id;
      label.htmlFor = input.id;
      if (values && Object.prototype.hasOwnProperty.call(values, field.id)) {
        input.value = typeof values[field.id] === "string" ? values[field.id] : "";
      }
      wrap.append(label, input);
      customValues.appendChild(wrap);
    });
  }

  roleAdd.addEventListener("click", () => {
    const name = roleInput.value.trim();
    if (!name) return;
    setRoles(roles().concat(name));
    roleInput.value = "";
    drawRoles(name);
    roleSelect.value = name;
  });
  roleInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); roleAdd.click(); }
  });
  customAdd.addEventListener("click", () => {
    const label = customInput.value.trim();
    if (!label) return;
    const id = "lore_" + Date.now().toString(36) + "_" +
      Math.random().toString(36).slice(2, 8);
    setFields(fields().concat({ id, label }));
    customInput.value = "";
    drawCustomFields(currentCustomValues());
  });
  customInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); customAdd.click(); }
  });

  const originalReadForm = window.readForm;
  window.readForm = function () {
    const character = originalReadForm.apply(this, arguments);
    const previous = character.loreDetails && typeof character.loreDetails === "object"
      ? character.loreDetails : {};
    const details = Object.assign({}, previous);
    creator.querySelectorAll("[data-ce-field]").forEach((input) => {
      details[input.dataset.ceField] = input.value;
    });
    const previousCustom = previous.custom && typeof previous.custom === "object"
      ? previous.custom : {};
    details.custom = Object.assign({}, previousCustom, currentCustomValues());
    character.loreDetails = details;
    return character;
  };
  const originalWriteForm = window.writeForm;
  window.writeForm = function (character) {
    originalWriteForm.apply(this, arguments);
    const details = character && character.loreDetails &&
      typeof character.loreDetails === "object" ? character.loreDetails : {};
    creator.querySelectorAll("[data-ce-field]").forEach((input) => {
      input.value = typeof details[input.dataset.ceField] === "string"
        ? details[input.dataset.ceField] : "";
    });
    drawRoles(roleSelect.value);
    drawCustomFields(details.custom && typeof details.custom === "object"
      ? details.custom : {});
  };

  const saveButton = $("save");
  if (saveButton && typeof saveButton.onclick === "function") {
    const originalSave = saveButton.onclick;
    saveButton.onclick = function (event) {
      const rolesSnapshot = roles();
      const fieldsSnapshot = fields();
      const result = originalSave.call(this, event);
      const cfg = config();
      if (cfg) {
        cfg.characterRoles = rolesSnapshot;
        cfg.characterLoreFields = fieldsSnapshot;
      }
      return result;
    };
  }

  function refreshLanguage() {
    const lang = language();
    rolePanel.querySelector("summary").textContent = copy[lang].roles;
    roleInput.placeholder = copy[lang].roleName;
    roleInput.setAttribute("aria-label", copy[lang].roleName);
    roleAdd.textContent = copy[lang].addRole;
    groups.inner.querySelector("summary").textContent = copy[lang].inner;
    groups.past.querySelector("summary").textContent = copy[lang].past;
    groups.traits.querySelector("summary").textContent = copy[lang].traits;
    customPanel.querySelector("summary").textContent = copy[lang].custom;
    customHint.textContent = copy[lang].customHint;
    customInput.placeholder = copy[lang].fieldName;
    customInput.setAttribute("aria-label", copy[lang].fieldName);
    customAdd.textContent = copy[lang].addField;
    fixedFields.forEach((field) => {
      const label = creator.querySelector('label[for="ce-' + field.key + '"]');
      if (label) label.textContent = field[lang];
    });
    drawRoles(roleSelect.value);
    drawCustomFields(currentCustomValues());
  }

  const style = document.createElement("style");
  style.textContent = ".ce-section{margin-top:12px;border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:rgba(0,0,0,.04)}.ce-section>summary{cursor:pointer;color:var(--brass);font-weight:600}.ce-section[open]>summary{margin-bottom:10px}.ce-field{margin:8px 0}.ce-field label{display:block;margin-bottom:4px}.ce-field textarea{width:100%;resize:vertical}.ce-inline-form{display:flex;gap:8px;margin:10px 0}.ce-inline-form input{flex:1;min-width:0}.ce-list{display:grid;gap:6px}.ce-list-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:5px 8px;border:1px solid var(--line);border-radius:6px}.ce-remove{padding:3px 9px;flex:0 0 auto}.ce-hint{display:block;color:var(--mute);margin:6px 0}.ce-custom-values{margin-top:12px}@media(max-width:600px){.ce-inline-form{flex-wrap:wrap}.ce-inline-form .btn{flex:0 0 auto}}";
  document.head.appendChild(style);
  drawRoles(roleSelect.value);
  drawCustomFields({});
  window.addEventListener("cronotinta:languagechange", refreshLanguage);
})();