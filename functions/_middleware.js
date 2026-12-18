// Protection du site par mot de passe (HTTP Basic Auth).
// Ce fichier est exécuté par Cloudflare Pages avant chaque requête,
// y compris pour les fichiers de public/ (cours, images, CSS).
// Le mot de passe n'est PAS écrit ici : il est lu dans la variable
// d'environnement SITE_PASSWORD, définie dans le tableau de bord Cloudflare.
// SITE_USER est facultatif : s'il est absent, n'importe quel identifiant
// est accepté, seul le mot de passe compte.

export async function onRequest({ request, next, env }) {
  const attendu = env.SITE_PASSWORD;

  // Sécurité par défaut : si la variable est oubliée, on bloque tout
  // au lieu de laisser le site ouvert.
  if (!attendu) {
    return new Response("Mot de passe non configuré sur le serveur.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const auth = request.headers.get("Authorization") || "";
  const [schema, encode] = auth.split(" ");

  if (schema === "Basic" && encode) {
    let decode = "";
    try {
      // atob ne gère que l'ASCII : on repasse par TextDecoder pour les accents.
      const octets = Uint8Array.from(atob(encode), (c) => c.charCodeAt(0));
      decode = new TextDecoder().decode(octets);
    } catch {
      decode = "";
    }
    const i = decode.indexOf(":");
    if (i >= 0) {
      const utilisateur = decode.slice(0, i);
      const motDePasse = decode.slice(i + 1);
      // Les deux comparaisons sont toujours faites, même si l'identifiant est faux.
      const userOk = env.SITE_USER ? await egal(utilisateur, env.SITE_USER) : true;
      const mdpOk = await egal(motDePasse, attendu);
      if (userOk && mdpOk) {
        const reponse = await next();
        // Empêche les caches partagés de servir une page protégée à quelqu'un d'autre.
        const copie = new Response(reponse.body, reponse);
        copie.headers.set("Cache-Control", "private, no-store");
        return copie;
      }
    }
  }

  return new Response("Accès réservé.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Vizion", charset="UTF-8"',
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

// Comparaison en temps constant.
// L'ancienne version sortait tout de suite quand les longueurs différaient :
// le temps de réponse révélait alors la longueur du mot de passe.
// On compare maintenant les empreintes SHA-256 des deux chaînes : elles font
// toujours 32 octets, quelle que soit la longueur du mot de passe, et la boucle
// parcourt toujours les 32 octets sans s'arrêter à la première différence.
const encodeur = new TextEncoder();

async function empreinte(texte) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encodeur.encode(texte)));
}

async function egal(a, b) {
  const [ea, eb] = await Promise.all([empreinte(a), empreinte(b)]);
  let r = 0;
  for (let k = 0; k < ea.length; k++) r |= ea[k] ^ eb[k];
  return r === 0;
}
