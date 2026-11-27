# MboaGeek — Procédure complète de production du blog

> Document de référence pour travailler sur le blog de **mboageek.com** depuis Claude Code.
> Il reprend tout ce qui a été mis en place de juillet à novembre 2026 : outillage, règles de rédaction, workflow de publication, images, pièges connus.
> Conseil : copie ce fichier à la racine du projet sous le nom `CLAUDE.md` pour que Claude Code le charge automatiquement à chaque session.

---

## 1. Contexte du site

| Élément | Valeur |
|---|---|
| Site | https://mboageek.com |
| CMS | WordPress + Divi 4 (Classic Editor) |
| Hébergement | Hostinger (CDN hcdn + LiteSpeed) |
| Cache | LiteSpeed Cache |
| SEO | Yoast SEO (gratuit) |
| Multilingue | Polylang (gratuit) — FR = langue par défaut, EN = secondaire, URLs EN en `/en/{slug}/` |
| Connecteur IA | WPAI / MCP Adapter, abilities préfixées `ewpa/` |
| Endpoint MCP | `https://mboageek.com/wp-json/mcp/mcp-adapter-default-server` |
| Plugins payants | **Aucun** — ne jamais en proposer |

**Positionnement éditorial** : agence web pour les PME du Cameroun / Afrique francophone **et** pour les entrepreneurs africains de la diaspora en Europe.

**Historique utile**
- Juillet 2026 : migration TranslatePress → Polylang, traduction FR→EN de tous les articles, pages et projets Divi.
- 17/07/2026 : piratage (backdoor + 58 faux articles casino) — nettoyé. Conséquence : les articles du 18/07 au 03/08 ont perdu leur image à la une (ré-habillés depuis).
- Depuis : lots successifs de 14 à 16 sujets (FR+EN), programmés à l'avance.

---

## 2. Connecter WPAI dans Claude Code

Le connecteur est un MCP **auto-hébergé** (WordPress MCP Adapter), pas un connecteur public.

Configuration type (à adapter selon la méthode d'auth que tu utilises déjà côté claude.ai) — fichier `.mcp.json` à la racine du projet :

```json
{
  "mcpServers": {
    "wpai": {
      "command": "npx",
      "args": ["-y", "@automattic/mcp-wordpress-remote@latest"],
      "env": {
        "WP_API_URL": "https://mboageek.com/wp-json/mcp/mcp-adapter-default-server",
        "WP_API_USERNAME": "TON_USER_WP",
        "WP_API_PASSWORD": "TON_APPLICATION_PASSWORD"
      }
    }
  }
}
```

- Le mot de passe est un **mot de passe d'application** WordPress (Utilisateurs → Profil → Mots de passe d'application), pas ton mot de passe de connexion.
- Ne commit jamais ce fichier avec les identifiants (ajoute `.mcp.json` au `.gitignore`).
- Vérification : lancer `claude`, puis `/mcp` → le serveur `wpai` doit apparaître comme connecté.
- Le connecteur doit être actif **au démarrage** de la session. S'il manque, c'est un problème d'activation du connecteur, pas du site.

Trois outils exposés :
- `mcp-adapter-discover-abilities` — liste les abilities
- `mcp-adapter-get-ability-info` — schéma d'une ability
- `mcp-adapter-execute-ability` — exécution (`ability_name` + `parameters`)

**Règle** : toujours passer `parameters: {}` même pour une ability sans argument (sinon échec silencieux).

---

## 3. Abilities `ewpa/` utilisées et leurs particularités

| Ability | Usage | Notes / pièges |
|---|---|---|
| `ewpa/site-stats` | Compteurs globaux | Premier appel pour un inventaire |
| `ewpa/get-categories` | Slugs + IDs + counts | |
| `ewpa/get-posts` | Lister des articles | Plafonné à **100**, pas d'offset → segmenter **par catégorie** (`category_name`), `status: "any"`, `numberposts: 100`. `order` en **MAJUSCULES** (`DESC`/`ASC`) |
| `ewpa/get-post` | Lire un article | Paramètre `post_id` |
| `ewpa/create-post` | Créer un article | `status: "future"` + `post_date: "YYYY-MM-DD HH:MM:SS"` pour programmer ; accepte `language` et `translation_of` (ID FR) pour lier directement la paire |
| `ewpa/set-post-language` | Langue Polylang | Si non fixée à la création |
| `ewpa/link-post-translation` | Lier FR ↔ EN | Paramètres : `original_post_id` + `translated_post_id` + `translated_language`. **L'ancien format objet `translations` renvoie « Permission denied »** |
| `ewpa/get-post-translations` | Vérifier le lien FR/EN | À lancer en contrôle final |
| `ewpa/yoast-update-seo` | Yoast | `post_id`, `focus_keyphrase`, `seo_title`, `seo_description`. Non réglable via `create-post`. Renvoie parfois une erreur d'auth au 1er essai → **relancer le même appel** |
| `ewpa/upload-image` | Image à la une | `url` (publique), `post_id`, `alt_text`, `title` → importe dans la médiathèque **et** définit l'image à la une en un seul appel |
| `ewpa/clear-cache` | Purge LiteSpeed | Toujours en dernière étape après un batch d'images |

Limites connues du MCP :
- Pas d'ability pour la **langue des termes** (catégories/tags) → passer par un snippet Code Snippets (`pll_set_term_language` + `pll_save_term_translations`), activé manuellement par toi. Les tags EN sont restés non traduits.
- Installation de plugins hors périmètre MCP.
- Contenu Divi : le texte vit dans `[et_pb_text]...[/et_pb_text]` ; le wrapper `wp:divi/placeholder` doit être conservé tel quel. Les articles depuis le 02/07/2026 sont en **HTML propre, sans Divi** — c'est le format à utiliser pour tout nouvel article.

---

## 4. Catégories (IDs)

| FR | ID | EN | ID |
|---|---|---|---|
| Sites internet (`sites-web`) | 29 | Websites (`websites`) | 103 |
| Conseils et astuces (`conseil`) | 6 | Tips and Tricks (`tips-and-tricks`) | 106 |
| Marketing digital (`marketing-digital`) | 32 | Digital Marketing (`digital-marketing`) | 115 |
| Applications mobiles (`applications-mobiles`) | 30 | Mobile Apps (`mobile-apps`) | 109 |
| Content management (`content-management`) | 31 | Content Management (`content-management-en`) | 112 |

Pages utiles pour les liens internes / CTA : contact FR `/contact/`, contact EN `/en/contact-2/`, blog EN `/en/blog-2/`, tarifs EN `/en/pricing/`.

---

## 5. Workflow d'un lot d'articles

### Étape 0 — Inventaire en direct (obligatoire)
Avant toute proposition de sujets, **interroger le site en direct**, jamais la mémoire (une suggestion basée sur une liste périmée a déjà proposé des doublons).

1. `ewpa/site-stats`
2. `ewpa/get-categories`
3. `ewpa/get-posts` pour **chaque** catégorie FR et EN (`numberposts: 100`, `status: "any"` pour inclure les programmés)
4. Si le total ne colle pas → c'est une catégorie oubliée, pas un problème de pagination.

Alternative hors MCP : le script `update-inventaire.mjs` régénère `mboageek-inventaire-articles.csv` (ID, langue, catégorie, date, titre, url) via l'API REST `https://mboageek.com/wp-json/wp/v2/posts?per_page=100` (arrêt sur réponse 400 = dernière page). Avec `WP_USER` / `WP_APP_PASSWORD` il inclut les articles programmés.

### Étape 1 — Choix des sujets
- Cibler les catégories sous-représentées (ex. Applications mobiles, Content management).
- Croiser avec Google Trends si fourni ; viser l'intersection **intention diaspora × contenu Cameroun** plutôt que les requêtes génériques FR/BE/CH impossibles à ranker.
- Anticiper la saisonnalité (Black Friday, rentrée, fêtes) avec une marge d'indexation.
- Signaler tout recouvrement possible avec un article existant.
- Présenter la liste + calendrier → **attendre la validation** avant de rédiger.

### Étape 2 — Rédaction (voir §6 pour les règles)
FR d'abord, puis EN (traduction adaptée, pas mot à mot).

### Étape 3 — Publication, pour chaque sujet
1. `ewpa/create-post` FR : titre, contenu HTML, extrait, catégorie FR, 3 tags, `status: "future"`, `post_date`.
2. `ewpa/create-post` EN : idem avec catégorie EN, `language: "en"`, `translation_of: {ID FR}`.
3. Si le lien n'est pas fait à la création → `ewpa/link-post-translation` (`original_post_id`, `translated_post_id`, `translated_language: "en"`).
4. `ewpa/yoast-update-seo` sur le FR puis sur l'EN (retry si erreur d'auth).

### Étape 4 — Contrôle
- `ewpa/get-post-translations` sur chaque ID FR → paire liée.
- Vérifier statut `future`, date, catégorie.
- Liste récap : sujet, date, ID FR / ID EN.

### Étape 5 — Ce que toi tu dois faire
- Ouvrir et **enregistrer** chaque article dans l'éditeur pour que le score Yoast passe au vert (voir §8).
- Relire les chiffres signalés comme « à vérifier ».

---

## 6. Règles de rédaction (permanentes)

### Lisibilité Yoast
- Voix passive : **≤ 10 %** des phrases.
- Phrases de plus de 20 mots : **≤ 25 %**.
- Mots de transition : **≥ 30 %** des phrases.
→ Phrases courtes, voix active, transitions fréquentes (« ensuite », « en effet », « par exemple », « donc », « cependant »…).

### SEO
- 1 mot-clé focus par article, présent dans le titre, le H1, l'intro, au moins un H2, le titre SEO et la meta description.
- Titre SEO + meta description renseignés via Yoast.
- Liens internes vers des articles / pages de service existants.
- **Au moins 1 lien externe** vers une source fiable.

### Structure GEO/AEO
- Réponse directe à la question dès l'introduction.
- H2 formulés en questions, H3 pour le détail.
- **FAQ** en fin d'article.
- CTA vers la page contact (et/ou WhatsApp).

### Fond et ton
- Le titre = la vraie requête de recherche ; le corps y répond de façon factuelle et honnête.
- Jamais d'accroche qui attaque, dénigre ou invente un problème chez un tiers.
- Le pivot commercial vient **après** la valeur informative.
- Ancrage local : MTN MoMo / Orange Money, prix en FCFA, mobile-first, CTA WhatsApp, angle diaspora quand pertinent.
- **Tutoiement** (« tes clients », « ton site »).
- Chiffres non vérifiables (frais stores, taux, budgets) → les signaler comme repères à vérifier.

### Format technique
- HTML propre, **sans Divi**.
- Extrait rempli.
- 3 tags : « Afrique francophone » + 2 spécifiques au sujet.

### Rythme
- Actuellement : **1 sujet par jour à 9h** (FR + EN), statut `future`.
- Lots précédents : 2 sujets/jour à 9h et 14h.
- Jour 1 d'un lot : si l'heure serveur est incertaine, publier directement (`status: "publish"`) plutôt que risquer une date passée (un article programmé dans le passé échoue ou part tout de suite).
- Liens vers un article du même lot : ils ne fonctionnent qu'à partir de la date de publication de l'article cible. Les permaliens des programmés sont en `?p=ID` — c'est acceptable, WordPress résout le canonique à la publication.

---

## 7. Images à la une (OG)

### Principe
1 illustration par **paire** FR/EN, copiée sous les deux slugs.

### Pipeline
1. Claude produit `prompts.md` (1 prompt meta.ai par sujet, avec les slugs FR/EN) et `articles.json` (1 entrée par article : `slug`, `lang`, `post_id`, `title`, `subtitle`).
2. Tu génères les images sur **meta.ai**.
3. Tu places chaque image en `input/{slug-fr}.png` et `input/{slug-en}.png`.
4. Tu lances `node build.js` (projet `mboageek-og`, @napi-rs/canvas, sans navigateur) → habillage en batch, matching par slug.
5. Tu déposes les images finales dans `https://mboageek.com/wp-content/uploads/og/`.
6. Claude lance `ewpa/upload-image` (url + post_id + alt_text) pour chaque article, puis `ewpa/clear-cache`.
   - Collision de nom dans la médiathèque → WordPress suffixe `-1`, l'image à la une est quand même bien assignée.

### Direction artistique des prompts (validée, ne pas remettre en cause)
- Une **métaphore visuelle conceptuelle**, jamais une transcription littérale du sujet.
- Gabarit exact :

```
Flat vector illustration, a simple flat character [métaphore avec objets-formes], solid colored background, orange accent color, empty negative space top-left and center, no text, no logos
```

- Accent **orange** sur fond uni. Les couleurs de marque (navy #093D67, or #C59A42) sont posées par le template, **jamais** dans le prompt.
- Exemples validés :
  - Maintenance / refonte : personnage sur une échelle qui répare une fissure sur une grande fenêtre-navigateur penchée, clé à molette, boulons qui flottent.
  - Site vitrine ou e-commerce : personnage à un embranchement, un chemin vers un panneau en forme de maison, l'autre vers un panneau en forme de caddie, hésitant.

### Charte du template d'habillage
- Format 1600×800 (2:1).
- Overlay crème #F3EBE0 (opacité variable).
- Titre en MAJUSCULES, bleu #093D67, police Mulish.
- Sous-titre en italique avec filets latéraux.
- Logo MboaGeek (PNG transparent) en haut à gauche, `www.mboageek.com` en bas à droite, or #C59A42.

---

## 8. Score Yoast « na » : à savoir

- Le contenu créé via l'API n'a **jamais** de score Yoast calculé : Yoast le calcule en JavaScript dans le navigateur, au clic « Mettre à jour ».
- L'outil Yoast « Optimisation des données SEO » **ne règle pas** ce problème (testé le 17/07).
- Aucun recalcul en masse fiable (les plugins tiers cassent des sites).
- Seule solution : ouvrir + enregistrer chaque contenu une fois. Comme le contenu est déjà optimisé, il passe au vert directement.

---

## 9. Pièges et règles de collaboration

- Toujours vérifier en direct sur le site plutôt que se fier à un historique ou une mémoire.
- Ne jamais inventer un chemin de menu, une option de plugin ou une donnée : partir des sorties réelles.
- Pas de raccourcis SEO (antidater, 100 backlinks en un jour).
- Travail en batch : tout produire en une session, WordPress publie seul.
- Réponses courtes, synthèse uniquement ; une seule étape de diagnostic à la fois.
- Pas de commande contenant le caractère « inférieur à » (absent de ton clavier).

---

## 10. Chantiers ouverts / idées en attente

- Réécrire le lot du 23/09 → 06/10 (28 articles) aux nouvelles normes de lisibilité Yoast (proposé, non tranché).
- Corriger les paragraphes mal placés / dupliqués des anciens articles « 10 qualités », « maintenance de site web », « booster sa créativité » (FR + EN).
- Pages dédiées par ville (Douala / Yaoundé), FAQ en URLs autonomes, inscription annuaires (Sortlist, etc.).
- Sujets Facebook / tendances notés : idcam.cm, concours police, prix du cacao, Denky Cameroun, CM2026, sites de paris sportifs.
- Déclinaison Facebook : 1 article pilier → plusieurs micro-contenus (visuels, carrousels, vidéo courte).

---

## 11. Checklist rapide d'un lot

- [ ] Connecteur `wpai` visible dans `/mcp`
- [ ] Inventaire live par catégorie (FR + EN)
- [ ] Sujets proposés → validés
- [ ] Rédaction FR conforme §6
- [ ] Traduction EN
- [ ] `create-post` FR + EN (future, date, catégorie, tags, extrait)
- [ ] Paire liée (Polylang)
- [ ] Yoast FR + EN
- [ ] Contrôle `get-post-translations` + récap IDs
- [ ] `prompts.md` + `articles.json`
- [ ] Images habillées → `/wp-content/uploads/og/`
- [ ] `upload-image` × N puis `clear-cache`
- [ ] Ouvrir/enregistrer dans l'éditeur (score Yoast)
