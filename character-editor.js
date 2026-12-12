(() => {
  "use strict";
  const ROLE_KEY = "cronotinta-custom-character-roles";
  const FIELD_KEY = "loreExtra";
  const fields = [
    ["personality_detail","Personalidad detallada","Detailed personality","Cómo piensa, siente, reacciona y se comporta en distintas situaciones…","How they think, feel, react, and behave in different situations…","textarea"],
    ["strengths","Virtudes","Strengths","Cualidades positivas, fortalezas y valores…","Positive qualities, strengths, and values…","textarea"],
    ["flaws","Defectos","Flaws","Contradicciones, malos hábitos y debilidades…","Contradictions, bad habits, and weaknesses…","textarea"],
    ["fears","Miedos y fobias","Fears and phobias","Qué teme, por qué y cómo afecta sus decisiones…","What they fear, why, and how it affects their decisions…","textarea"],
    ["traumas","Traumas y experiencias dolorosas","Traumas and painful experiences","Qué ocurrió, qué consecuencias dejó y qué situaciones pueden desencadenar recuerdos…","What happened, its lasting effects, and what may trigger those memories…","textarea"],
    ["motivations","Motivaciones y ambiciones","Motivations and ambitions","Qué lo impulsa, qué desea conseguir y qué estaría dispuesto a sacrificar…","What drives them, what they want to achieve, and what they would sacrifice…","textarea"],
    ["relationships","Relaciones importantes","Important relationships","Familia, amistades, rivales, romances, enemigos y vínculos complejos…","Family, friends, rivals, romances, enemies, and complex bonds…","textarea"],
    ["life_events","Eventos que marcaron su vida","Life-defining events","Momentos decisivos, descubrimientos, victorias, fracasos y cambios…","Turning points, discoveries, victories, failures, and changes…","textarea"],
    ["deaths_caused","Muertes que ha causado","Deaths they have caused","A quién mató, en qué circunstancias, por qué y cómo afronta las consecuencias…","Who they killed, under what circumstances, why, and how they deal with the consequences…","textarea"],
    ["losses","Personas que ha perdido","People they have lost","Personas importantes que murieron, desaparecieron o abandonaron su vida…","Important people who died, disappeared, or left their life…","textarea"],
    ["status","Estado actual","Current status","","","select"],
    ["occupation","Ocupación / función","Occupation / role","Oficio, cargo, profesión…","Trade, position, profession…","input"],
    ["affiliation","Afiliación / grupo","Affiliation / group","Reino, organización, familia, facción…","Kingdom, organization, family, faction…","input"],
    ["narrative_arc","Evolución y arco narrativo","Character development and narrative arc","Cómo cambia a lo largo de la historia, qué aprende y en qué se convierte…","How they change throughout the story, what they learn, and who they become…","textarea"],
    ["notes","Notas adicionales de lore","Additional lore notes","Detalles, curiosidades, contradicciones o información que no encaja en otros apartados…","Details, trivia, contradictions, or information that does not fit elsewhere…","textarea"]
  ];
  const statuses = [
    ["","Sin especificar","Unspecified"],["Vivo","Vivo","Alive"],["Muerto","Muerto","Dead"],
    ["Desaparecido","Desaparecido","Missing"],["Desconocido","Desconocido","Unknown"],
    ["Resucitado","Resucitado","Resurrected"],["Otro","Otro","Other"]
  ];
  const language = () => {
    try { return localStorage.getItem("cronotinta-language") === "es" ? "es" : (document.documentElement.lang === "es" ? "es" : "en"); }
    catch (_) { return document.documentElement.lang === "es" ? "es" : "en"; }
  };
  const addRoleOption = (select, name) => {
    const value = String(name || "").trim().slice(0,40);
    if (!value || Array.from(select.options).some(o => o.value === value)) return;
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  };
  const loadRoles = select => {
    try {
      const saved = JSON.parse(localStorage.getItem(ROLE_KEY) || "[]");
      if (Array.isArray(saved)) saved.filter(x => typeof x === "string").forEach(x => addRoleOption(select,x));
    } catch (_) {}
  };
  const mount = () => {
    const role = document.getElementById("rol");
    const lore = document.querySelector('.tab[data-t="Lore"]');
    if (!role || !lore || lore.dataset.expanded === "true") return;
    lore.dataset.expanded = "true";
    loadRoles(role);
    const roleWrap = document.createElement("div");
    roleWrap.style.cssText = "display:flex;gap:8px;margin-top:6px;align-items:stretch";
    const roleInput = document.createElement("input");
    roleInput.type = "text";
    roleInput.maxLength = 40;
    roleInput.id = "ctCustomRole";
    roleInput.setAttribute("aria-label","Nuevo rol");
    roleInput.style.flex = "1 1 auto";
    const roleButton = document.createElement("button");
    roleButton.type = "button";
    roleButton.className = "btn";
    roleButton.style.flex = "0 0 auto";
    const updateRoleText = () => {
      const es = language() === "es";
      roleInput.placeholder = es ? "Crear un rol personalizado…" : "Create a custom role…";
      roleButton.textContent = es ? "+ Añadir rol" : "+ Add role";
      roleInput.setAttribute("aria-label", es ? "Nuevo rol" : "New role");
    };
    const addRole = () => {
      const value = roleInput.value.trim().slice(0,40);
      if (!value) { if (typeof window.toast === "function") window.toast(language()==="es"?"Escribe un nombre para el nuevo rol.":"Enter a name for the new role."); return; }
      addRoleOption(role,value);
      role.value = value;
      try {
        const saved = JSON.parse(localStorage.getItem(ROLE_KEY) || "[]");
        const list = Array.isArray(saved) ? saved : [];
        if (!list.includes(value)) { list.push(value); localStorage.setItem(ROLE_KEY,JSON.stringify(list)); }
      } catch (_) {}
      roleInput.value = "";
      if (typeof window.toast === "function") window.toast(language()==="es"?"Rol personalizado añadido.":"Custom role added.");
    };
    roleButton.addEventListener("click",addRole);
    roleInput.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();addRole();}});
    roleWrap.append(roleInput,roleButton);
    role.insertAdjacentElement("afterend",roleWrap);
    updateRoleText();

    const section = document.createElement("section");
    section.dataset.characterLoreExtra = "true";
    section.style.cssText = "display:flex;flex-direction:column;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)";
    const heading = document.createElement("h3");
    heading.style.cssText = "color:var(--brass);font-size:1.2rem;margin:0";
    section.appendChild(heading);
    const controls = {};
    fields.forEach(([key,esLabel,enLabel,esPlaceholder,enPlaceholder,type]) => {
      const wrap = document.createElement("div");
      const label = document.createElement("label");
      label.htmlFor = "ctLore_" + key;
      const control = document.createElement(type === "textarea" ? "textarea" : type === "select" ? "select" : "input");
      control.id = "ctLore_" + key;
      if (type === "input") control.type = "text";
      if (type === "select") statuses.forEach(([value,es,en]) => {
        const option=document.createElement("option");option.value=value;option.textContent=language()==="es"?es:en;control.appendChild(option);
      });
      if (type === "textarea") control.style.minHeight = "82px";
      controls[key] = control;
      wrap.append(label,control);
      section.appendChild(wrap);
      label.dataset.es = esLabel; label.dataset.en = enLabel;
      control.dataset.esPlaceholder = esPlaceholder; control.dataset.enPlaceholder = enPlaceholder;
    });
    const loreText = lore.querySelector("#lore");
    const anchor = lore.querySelector("#sec")?.parentElement;
    if (anchor) lore.insertBefore(section,anchor); else lore.appendChild(section);

    const applyLanguage = () => {
      const es = language() === "es";
      heading.textContent = es ? "Psicología y lore ampliado" : "Psychology and expanded lore";
      section.querySelectorAll("label[data-es]").forEach(label=>label.textContent=es?label.dataset.es:label.dataset.en);
      section.querySelectorAll("textarea,input").forEach(control=>{
        control.placeholder=es?control.dataset.esPlaceholder||"":control.dataset.enPlaceholder||"";
      });
      const status=controls.status;
      if(status) Array.from(status.options).forEach((option,index)=>option.textContent=es?statuses[index][1]:statuses[index][2]);
      updateRoleText();
    };
    applyLanguage();
    const observer = new MutationObserver(applyLanguage);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
    window.addEventListener("storage",e=>{if(e.key==="cronotinta-language")applyLanguage();});

    const originalRead = window.readForm;
    const originalWrite = window.writeForm;
    if (typeof originalRead === "function") {
      window.readForm = function() {
        const data = originalRead.apply(this,arguments);
        data[FIELD_KEY] = {};
        Object.keys(controls).forEach(key=>data[FIELD_KEY][key]=controls[key].value);
        return data;
      };
    }
    if (typeof originalWrite === "function") {
      window.writeForm = function(character) {
        if (character && character.rol) addRoleOption(role,character.rol);
        const result = originalWrite.apply(this,arguments);
        const extra = character && character[FIELD_KEY] && typeof character[FIELD_KEY] === "object" ? character[FIELD_KEY] : {};
        Object.keys(controls).forEach(key=>controls[key].value=extra[key] == null ? "" : extra[key]);
        applyLanguage();
        return result;
      };
    }
    if (loreText) loreText.setAttribute("aria-label","Historia del personaje");
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",mount,{once:true});
  else mount();
})();