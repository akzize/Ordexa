/**
 * The French texts. The key is the English text, exactly as it stands in the code.
 * `bunx tsc --noEmit` fails when the code uses a text that is missing here.
 *
 * - Say "vous" to the reader, and avoid forms that depend on their gender.
 * - Write ’ and not ', and ` ` (a space that doesn't break the line) before : ; ! ? and inside « ».
 * - A name in braces, such as {name}, is filled in by the app and must stay as it is.
 */
export const fr = {
  // General
  'Actions': 'Actions',
  'Cancel': 'Annuler',
  'Close': 'Fermer',
  'Close modal': 'Fermer la fenêtre',
  'Continue': 'Continuer',
  'Copy': 'Copier',
  'Delete': 'Supprimer',
  'Deleting…': 'Suppression…',
  'Creating…': 'Création…',
  'Link copied': 'Lien copié',
  'Loading…': 'Chargement…',
  'Loading Ordexa': 'Chargement d’Ordexa',
  'Loading page': 'Chargement de la page',
  'Loading {page}': 'Chargement : {page}',
  'More': 'Plus',
  'Name': 'Nom',
  'Open': 'Ouvrir',
  'Opening…': 'Ouverture…',
  'Save': 'Enregistrer',
  'Saved': 'Enregistré',
  'Saving…': 'Enregistrement…',
  'Share': 'Partager',
  'Title': 'Titre',
  'Try again': 'Réessayer',
  'Trying again…': 'Nouvel essai…',

  // Dates
  'Just now': 'À l’instant',
  '{count} min ago': 'il y a {count} min',
  'Today': 'Aujourd’hui',
  'Tomorrow': 'Demain',
  'Yesterday': 'Hier',
  'No date': 'Sans date',
  'Pick a date': 'Choisir une date',
  'Choose a date': 'Choisir une date',
  'Clear date': 'Effacer la date',
  'Previous month': 'Mois précédent',
  'Next month': 'Mois suivant',

  // Problems
  "Can't reach the server": 'Le serveur ne répond pas',
  "Can't reach the server. Check your connection and try again.":
    'Le serveur ne répond pas. Vérifiez votre connexion et réessayez.',
  "Ordexa's server isn't answering. Check your connection, then try again.":
    'Le serveur d’Ordexa ne répond pas. Vérifiez votre connexion, puis réessayez.',
  'Something went wrong. Try again.': 'Une erreur s’est produite. Réessayez.',
  'Something went wrong on the server. Try again in a moment.':
    'Une erreur s’est produite sur le serveur. Réessayez dans un instant.',
  'It was deleted, or you no longer have access to it.': 'L’élément a été supprimé, ou vous n’y avez plus accès.',
  'Too many attempts. Wait a minute and try again.': 'Trop de tentatives. Attendez une minute et réessayez.',
  "You're already signed in. Reload the page to continue.":
    'Vous avez déjà ouvert une session. Rechargez la page pour continuer.',

  // Navigation
  'Breadcrumb': 'Fil d’Ariane',
  'Calendar': 'Calendrier',
  'Dashboard': 'Tableau de bord',
  'Workspace dashboard': 'Tableau de bord',
  'Dev journal': 'Journal de dev',
  'Docs': 'Docs',
  'Documentation': 'Documentation',
  'Ordexa Docs': 'Docs Ordexa',
  'Home': 'Accueil',
  'Inbox': 'Notifications',
  'My tasks': 'Mes tâches',
  'Projects': 'Projets',
  'Reports': 'Rapports',
  'Settings': 'Paramètres',
  'Sidebar': 'Barre latérale',
  'Tasks': 'Tâches',
  'Time tracking': 'Suivi du temps',
  'Workspace': 'Espace de travail',
  'Workspaces': 'Espaces de travail',
  'Workspace navigation': 'Navigation de l’espace',
  'Mobile navigation': 'Navigation mobile',
  'All workspaces': 'Tous les espaces',
  'Switch workspace': 'Changer d’espace',
  'Switch workspace: {name}': 'Changer d’espace : {name}',
  'Invite people': 'Inviter des personnes',
  'Expand sidebar': 'Agrandir la barre latérale',
  'Collapse sidebar': 'Réduire la barre latérale',
  'New journal': 'Nouveau journal',
  'New page': 'Nouvelle page',
  'No pages yet': 'Aucune page',

  // Display settings
  'Language': 'Langue',
  'Light': 'Clair',
  'Dark': 'Sombre',
  'Light mode': 'Mode clair',
  'Dark mode': 'Mode sombre',
  'Switch': 'Changer',
  'Toggle theme': 'Changer de thème',
  'Toggle light or dark theme': 'Passer du thème clair au thème sombre',
  'Use light theme': 'Utiliser le thème clair',
  'Use dark theme': 'Utiliser le thème sombre',
  'Interface density': 'Densité de l’affichage',
  'Comfortable': 'Aéré',
  'Compact': 'Compact',
  'Use comfortable density': 'Utiliser l’affichage aéré',
  'Use compact density': 'Utiliser l’affichage compact',

  // Notifications
  'Open notifications': 'Ouvrir les notifications',
  'No notifications yet': 'Aucune notification',
  'Mark all read': 'Tout marquer comme lu',
  'Unread': 'Non lu',
  'All inbox notifications marked read': 'Toutes les notifications sont marquées comme lues',

  // Command palette
  'Command palette': 'Palette de commandes',
  'Open command palette': 'Ouvrir la palette de commandes',
  'Close command palette': 'Fermer la palette de commandes',
  'Jump to anything...': 'Aller à...',
  'Esc': 'Échap',
  'Search commands, projects, tasks, and docs': 'Rechercher des commandes, projets, tâches et docs',
  'Search tasks, projects, and commands': 'Tâche, projet, commande...',
  'Search results': 'Résultats de la recherche',
  'No matching results.': 'Aucun résultat.',

  // Signing in
  'Sign in': 'Se connecter',
  'Signing in…': 'Connexion…',
  'Sign out': 'Se déconnecter',
  'Signing out…': 'Déconnexion…',
  'Sign out first': 'Déconnectez-vous d’abord',
  'Sign out and continue': 'Se déconnecter et continuer',
  "Couldn't sign you out. Try again.": 'La déconnexion a échoué. Réessayez.',
  'Email': 'Adresse e-mail',
  'Password': 'Mot de passe',
  'Repeat password': 'Répétez le mot de passe',
  'At least 8 characters.': 'Au moins 8 caractères.',
  'Keep me signed in': 'Se souvenir de moi',
  'Forgot password?': 'Mot de passe oublié ?',
  'New here? Ask a workspace owner for an invitation link.':
    'Pas encore de compte ? Demandez un lien d’invitation au propriétaire d’un espace de travail.',
  'Setting up Ordexa?': 'Vous installez Ordexa ?',
  'Create the first account': 'Créer le premier compte',
  'Signed in as {email}.': 'Compte utilisé : {email}.',

  // Signing in with GitHub or Google
  'or': 'ou',
  'Continue with {provider}': 'Continuer avec {provider}',
  'Something went wrong with {provider}. Try again.': 'Une erreur s’est produite avec {provider}. Réessayez.',
  "This {provider} account isn't connected to an Ordexa account. If you have one, sign in with your password, then connect {provider} in the settings.":
    'Ce compte {provider} n’est associé à aucun compte Ordexa. Si vous en avez un, connectez-vous avec votre mot de passe, puis associez {provider} dans les paramètres.',
  'This invitation is no longer valid. Ask for a new one.':
    'Cette invitation n’est plus valable. Demandez-en une autre.',
  'Your {provider} account has no verified email address. Add one there, or choose a password here.':
    'Votre compte {provider} n’a pas d’adresse e-mail vérifiée. Ajoutez-en une, ou choisissez un mot de passe ici.',
  'There is already an Ordexa account with this email address. Sign in with your password, then connect {provider} in the settings.':
    'Un compte Ordexa utilise déjà cette adresse e-mail. Connectez-vous avec votre mot de passe, puis associez {provider} dans les paramètres.',
  'This {provider} account is already connected to another Ordexa account.':
    'Ce compte {provider} est déjà associé à un autre compte Ordexa.',
  '{provider} is connected. You can sign in with it from now on.':
    '{provider} est associé. Vous pouvez désormais l’utiliser pour vous connecter.',
  'Sign in with': 'Se connecter avec',
  'Connected': 'Associé',
  'Not connected': 'Non associé',
  'Connect': 'Associer',
  'Connect {provider}': 'Associer {provider}',
  'Disconnect': 'Dissocier',
  'Disconnect {provider}': 'Dissocier {provider}',
  'Disconnect {provider}?': 'Dissocier {provider} ?',
  'Disconnecting…': 'Dissociation…',
  "You won't be able to sign in with {provider} until you connect it again.":
    'Vous ne pourrez plus vous connecter avec {provider} tant que vous ne l’aurez pas associé de nouveau.',

  // Privacy
  'Privacy': 'Confidentialité',
  'What Ordexa keeps about you, and why. Ordexa is a private tool for one team, not a public service.':
    'Ce qu’Ordexa conserve à votre sujet, et pourquoi. Ordexa est un outil privé pour une équipe, pas un service public.',
  'What Ordexa keeps': 'Ce qu’Ordexa conserve',
  'Your account: your name, your email address and your password. The password is stored scrambled, so nobody can read it.':
    'Votre compte : votre nom, votre adresse e-mail et votre mot de passe. Le mot de passe est enregistré sous une forme brouillée, que personne ne peut lire.',
  'If you sign in with GitHub or Google: your account number there and your profile picture, and your username for GitHub. Ordexa never sees your password there, and cannot do anything in those accounts.':
    'Si vous vous connectez avec GitHub ou Google : le numéro de votre compte et votre photo de profil, ainsi que votre nom d’utilisateur GitHub. Ordexa ne voit jamais votre mot de passe sur ces services, et ne peut rien faire dans ces comptes.',
  'Your work: the workspaces, projects, tasks, subtasks, comments, docs and journal entries that you add, and a history of the changes to tasks.':
    'Votre travail : les espaces de travail, projets, tâches, sous-tâches, commentaires, docs et entrées de journal que vous ajoutez, et l’historique des modifications des tâches.',
  'If your team connects GitHub: the names of the GitHub accounts and repositories that it chooses.':
    'Si votre équipe associe GitHub : les noms des comptes et des dépôts GitHub qu’elle choisit.',
  'While you are signed in: a cookie that keeps you signed in. The server keeps your IP address and the name of your browser with it.':
    'Pendant votre session : un cookie qui maintient la connexion. Le serveur conserve avec elle votre adresse IP et le nom de votre navigateur.',
  'The calendar, your language and the light or dark mode are only saved in your browser. They are not sent to the server.':
    'Le calendrier, votre langue et le mode clair ou sombre sont enregistrés uniquement dans votre navigateur. Ils ne sont pas envoyés au serveur.',
  'Who sees it': 'Qui y a accès',
  'The people in your workspaces see your name, your email address and your picture, and what you add to those workspaces.':
    'Les membres de vos espaces de travail voient votre nom, votre adresse e-mail et votre photo, ainsi que ce que vous ajoutez à ces espaces.',
  'Who else handles it': 'Les autres services',
  'Vercel serves the app, and Hostinger runs the server and the database. Like most websites, they keep short logs of visits, with IP addresses.':
    'Vercel héberge l’application, et Hostinger le serveur et la base de données. Comme la plupart des sites, ils conservent brièvement un journal des visites, avec les adresses IP.',
  'Resend sends the emails to reset a password, so it sees your email address and that message.':
    'Resend envoie les e-mails de réinitialisation du mot de passe, et voit donc votre adresse e-mail et ce message.',
  'GitHub and Google confirm who you are, when you sign in with them.':
    'GitHub et Google confirment votre identité quand vous vous connectez avec eux.',
  'GitHub confirms which accounts you own, when you connect one to a workspace. Ordexa does not keep access to your GitHub account afterwards.':
    'GitHub confirme quels comptes vous appartiennent quand vous en associez un à un espace de travail. Ordexa ne garde pas ensuite d’accès à votre compte GitHub.',
  'Ordexa has no ads and no tracking, and never sells or shares what it keeps.':
    'Ordexa n’affiche pas de publicité, ne vous suit pas, et ne vend ni ne partage jamais ce qu’il conserve.',
  'How long it is kept': 'Combien de temps',
  'As long as your account exists. Copies of the database are made for backups, and are deleted after a few weeks.':
    'Tant que votre compte existe. Des copies de la base de données sont faites pour les sauvegardes, et supprimées au bout de quelques semaines.',
  'Your choices': 'Vos choix',
  'You can disconnect GitHub or Google in the settings. To see, correct or delete what Ordexa keeps about you, or to delete your account, ask the person who runs Ordexa for your team.':
    'Vous pouvez dissocier GitHub ou Google dans les paramètres. Pour consulter, corriger ou supprimer ce qu’Ordexa conserve à votre sujet, ou pour supprimer votre compte, adressez-vous à la personne qui gère Ordexa pour votre équipe.',
  'Last updated {date}': 'Mis à jour le {date}',

  // Forgotten password
  'Forgot your password?': 'Mot de passe oublié ?',
  "Enter your email and we'll send you a link to choose a new one.":
    'Indiquez votre adresse e-mail et nous vous enverrons un lien pour en choisir un nouveau.',
  'Send link': 'Envoyer le lien',
  'Sending…': 'Envoi…',
  'Check your email': 'Consultez vos e-mails',
  'If {email} has an account, we sent it a link to choose a new password.':
    'Si {email} a un compte, nous lui avons envoyé un lien pour choisir un nouveau mot de passe.',
  'Back to sign in': 'Retour à la connexion',
  'Choose a new password': 'Choisissez un nouveau mot de passe',
  'For {email}': 'Pour {email}',
  'Change password': 'Changer le mot de passe',
  'Changing password…': 'Changement du mot de passe…',
  'Password changed. Sign in with your new one.': 'Mot de passe changé. Connectez-vous avec le nouveau.',
  'This link is incomplete': 'Ce lien est incomplet',
  'Open the link from your email again, or ask for a new one.':
    'Ouvrez de nouveau le lien reçu par e-mail, ou demandez-en un autre.',
  'Link not working?': 'Le lien ne fonctionne pas ?',
  'Get a new one': 'En demander un autre',
  "You're signed in as {current}. Sign out to choose a new password for {email}.":
    'Vous utilisez le compte {current}. Déconnectez-vous pour choisir un nouveau mot de passe pour {email}.',

  // New account
  'Create account': 'Créer le compte',
  'Create an account': 'Créer un compte',
  'Create your account': 'Créez votre compte',
  'Creating account…': 'Création du compte…',
  'Already have an account?': 'Vous avez déjà un compte ?',
  'This works once, when Ordexa is new. Everyone else joins with an invitation link.':
    'Cela ne fonctionne qu’une fois, à l’installation d’Ordexa. Les autres personnes utilisent un lien d’invitation.',
  "You'll join the workspace as soon as your account is ready.":
    'Vous rejoindrez l’espace de travail dès que votre compte sera prêt.',

  // Invitation page
  'Loading invitation': 'Chargement de l’invitation',
  "Can't open this invitation": 'Impossible d’ouvrir cette invitation',
  "This invitation doesn't work": 'Cette invitation ne fonctionne pas',
  'Go to Ordexa': 'Aller sur Ordexa',
  'Join {workspace}': 'Rejoindre {workspace}',
  'Join workspace': 'Rejoindre l’espace',
  'Joining…': 'Un instant…',
  '{name} invited you to join as {role}.': '{name} vous invite à rejoindre cet espace en tant que {role}.',
  "You're invited to join as {role}.": 'On vous invite à rejoindre cet espace en tant que {role}.',
  'an owner': 'propriétaire',
  'a member': 'membre',
  'I already have an account': 'J’ai déjà un compte',
  'Use another account': 'Utiliser un autre compte',
  'You joined {workspace}': 'Vous avez rejoint {workspace}',

  // Choosing a workspace
  'Choose a workspace': 'Choisissez un espace de travail',
  'Create your first workspace': 'Créez votre premier espace de travail',
  'Each workspace has its own projects, tasks and people.':
    'Chaque espace de travail a ses propres projets, tâches et membres.',
  'A workspace holds your projects, tasks and the people you share them with. If someone invited you, join with the link they sent.':
    'Un espace de travail contient vos projets, vos tâches et les personnes avec qui vous les partagez. Si vous avez reçu une invitation, utilisez son lien pour rejoindre un espace.',
  'Filter workspaces...': 'Filtrer les espaces...',
  'No matching workspaces': 'Aucun espace trouvé',
  'Try a different filter term or create a new workspace.': 'Essayez un autre mot ou créez un nouvel espace.',
  'Clear filter': 'Effacer le filtre',
  '{count} project': '{count} projet',
  '{count} projects': '{count} projets',
  '{count} person': '{count} personne',
  '{count} people': '{count} personnes',
  "Couldn't open that workspace. Try again.": 'Impossible d’ouvrir cet espace. Réessayez.',
  'Ordexa Workspace Suite · Self-hosted team planning & documentation':
    'Ordexa · Planification et documentation d’équipe, sur votre propre serveur',

  // New workspace
  'Create workspace': 'Créer un espace',
  'Created {name}': 'Espace {name} créé',
  'e.g. Studio Violet': 'ex. : Studio Violet',
  'Category': 'Catégorie',
  'Workspace category': 'Catégorie de l’espace de travail',
  'Professional': 'Professionnel',
  'Freelance': 'Freelance',
  'Personal': 'Personnel',
  'Description (optional)': 'Description (facultative)',
  'Join with a link': 'Rejoindre avec un lien',
  'Invitation link': 'Lien d’invitation',
  'Paste the link that a workspace owner sent you.':
    'Collez le lien que le propriétaire d’un espace vous a envoyé.',
  "This isn't an invitation link. Ask for a new one.":
    'Ce n’est pas un lien d’invitation. Demandez-en un autre.',

  // New project
  'Create project': 'Créer un projet',
  'Create a project': 'Créer un projet',
  'Created project {name}': 'Projet {name} créé',
  'e.g. Website': 'ex. : Site web',
  'Task prefix': 'Préfixe des tâches',
  "Starts the number of every task, such as WEB-12. You can't change it later.":
    'Commence le numéro de chaque tâche, comme WEB-12. Vous ne pourrez plus le changer.',

  // GitHub repositories
  'GitHub repositories': 'Dépôts GitHub',
  'Repository of {project}': 'Dépôt : {project}',
  'No repository': 'Aucun dépôt',
  'Create a project first, then link it here.': 'Créez d’abord un projet, puis associez-le ici.',
  '{account} is suspended on GitHub.': '{account} est suspendu sur GitHub.',
  'Choose the repositories of {account} on GitHub': 'Choisir les dépôts de {account} sur GitHub',
  "Couldn't load the GitHub repositories.": 'Impossible de charger les dépôts GitHub.',
  'Connect GitHub': 'Associer GitHub',
  'Connect another GitHub account': 'Associer un autre compte GitHub',
  'Connect a GitHub account or organization, then link each project to one of its repositories.':
    'Associez un compte ou une organisation GitHub, puis associez chaque projet à l’un de ses dépôts.',
  'Disconnect {account}': 'Dissocier {account}',
  'Disconnect {account}?': 'Dissocier {account} ?',
  "Projects linked to its repositories will be unlinked. Ordexa stays installed on GitHub, where the account's owner can remove it.":
    'Les projets associés à ses dépôts seront dissociés. Ordexa reste installé sur GitHub, où le propriétaire du compte peut le retirer.',
  'GitHub is connected. Link each project to its repository below.':
    'GitHub est associé. Associez ci-dessous chaque projet à son dépôt.',
  'Something went wrong with GitHub. Try again.': 'Un problème est survenu avec GitHub. Réessayez.',
  'An owner of the organization must approve Ordexa on GitHub first. Then connect it here again.':
    'Un propriétaire de l’organisation doit d’abord approuver Ordexa sur GitHub. Associez-la ensuite ici à nouveau.',
  'Only the owner of a GitHub account or organization can connect it.':
    'Seul le propriétaire d’un compte ou d’une organisation GitHub peut l’associer.',
  'This GitHub account is already connected to another workspace.':
    'Ce compte GitHub est déjà associé à un autre espace de travail.',

  // Workspace settings
  'Workspace settings': 'Paramètres de l’espace de travail',
  'People in {workspace}': 'Membres : {workspace}',
  '(you)': '(vous)',
  'Role': 'Rôle',
  'Role of {name}': 'Rôle : {name}',
  'Owner': 'Propriétaire',
  'Member': 'Membre',
  'Owner: also manages people and settings': 'Propriétaire : gère aussi les membres et les paramètres',
  'Member: works on projects and tasks': 'Membre : travaille sur les projets et les tâches',
  '{name} is now {role}': '{name} est maintenant {role}',
  'Stop being an owner?': 'Ne plus être propriétaire ?',
  'Become a member': 'Devenir membre',
  "You won't be able to manage people any more, and unused invitation links you made stop working. Only another owner can make you an owner again.":
    'Vous ne pourrez plus gérer les membres, et vos liens d’invitation non utilisés ne fonctionneront plus. Seul un autre propriétaire pourra vous rendre ce rôle.',
  'Leave workspace': 'Quitter l’espace',
  'Leave {name}?': 'Quitter {name} ?',
  'Leaving…': 'Un instant…',
  'You left {name}': 'Vous avez quitté {name}',
  "You won't see this workspace any more. Your tasks stay, but with nobody assigned, and so do your comments. You need a new invitation to come back.":
    'Vous ne verrez plus cet espace de travail. Vos tâches y restent, sans responsable, ainsi que vos commentaires. Il vous faudra une nouvelle invitation pour revenir.',
  'Remove {name}': 'Retirer {name}',
  'Remove {name}?': 'Retirer {name} ?',
  'Remove person': 'Retirer',
  'Removing…': 'Un instant…',
  'Removed {name}': '{name} ne fait plus partie de l’espace',
  "They won't see {workspace} any more. Their tasks stay, but with nobody assigned, and so do their comments. They need a new invitation to come back.":
    'Cette personne ne verra plus {workspace}. Ses tâches y restent, sans responsable, ainsi que ses commentaires. Il lui faudra une nouvelle invitation pour revenir.',
  'Former member': 'Ancien membre',
  'Deleted account': 'Compte supprimé',

  // Invitations
  'Invite someone': 'Inviter une personne',
  'Invite someone else': 'Inviter une autre personne',
  'Create invitation link': 'Créer un lien d’invitation',
  "Send this link to one person. It works once, for a week, and won't be shown again.":
    'Envoyez ce lien à une seule personne. Il fonctionne une fois, pendant une semaine, et ne sera plus affiché.',
  "Couldn't copy. Select the link and copy it yourself.":
    'La copie a échoué. Sélectionnez le lien et copiez-le vous-même.',
  'Unused invitations': 'Invitations non utilisées',
  "Couldn't load the unused invitations.": 'Impossible de charger les invitations non utilisées.',
  'by {name}': 'par {name}',
  'Works until {date}': 'Valable jusqu’au {date}',
  'Delete invitation': 'Supprimer l’invitation',
  'Delete this invitation?': 'Supprimer cette invitation ?',
  'Its link stops working. To invite the person after all, create a new link.':
    'Son lien ne fonctionnera plus. Pour inviter quand même la personne, créez un nouveau lien.',
  'Invitation deleted': 'Invitation supprimée',

  // Dashboard
  'Good morning!': 'Bonjour !',
  'Good morning, {name}!': 'Bonjour {name} !',
  'Nothing is due today.': 'Rien à finir aujourd’hui.',
  '{count} task is due today.': '{count} tâche à finir aujourd’hui.',
  '{count} tasks are due today.': '{count} tâches à finir aujourd’hui.',
  'New doc': 'Nouveau doc',
  'Log bug': 'Signaler un bug',
  'All tasks': 'Toutes les tâches',
  'Tasks belong to projects. Create the first one to get started.':
    'Les tâches appartiennent à des projets. Créez le premier pour commencer.',
  '{done} of {total} tasks done': 'Tâches terminées : {done} sur {total}',
  '{count} open bug': '{count} bug ouvert',
  '{count} open bugs': '{count} bugs ouverts',
  'Upcoming deadlines': 'Prochaines échéances',
  'No open tasks with a due date': 'Aucune tâche ouverte avec une échéance',
  'Open bugs': 'Bugs ouverts',
  'No open bugs': 'Aucun bug ouvert',
  'Bug tracker': 'Suivi des bugs',
  'No events on {date}': 'Aucun événement le {date}',
  'Schedule': 'Planifier',
  'Recent documents': 'Documents récents',
  'All docs': 'Tous les docs',
  'No documents yet': 'Aucun document',
  'Recent activity': 'Activité récente',
  'No activity yet': 'Aucune activité',
  '{name} created': '{name} a créé',
  '{name} logged bug': '{name} a signalé le bug',
  'in {project}': 'dans {project}',
  'a project': 'un projet',

  // Task words
  'Task': 'Tâche',
  'Task {key}': 'Tâche {key}',
  'Bug': 'Bug',
  'Bugs': 'Bugs',
  'Key': 'Clé',
  'Project': 'Projet',
  'Status': 'Statut',
  'Type': 'Type',
  'Todo': 'À faire',
  'In progress': 'En cours',
  'In review': 'En revue',
  'Done': 'Terminé',
  'Priority': 'Priorité',
  'Urgent': 'Urgente',
  'High': 'Haute',
  'Medium': 'Moyenne',
  'Low': 'Basse',
  'Assignee': 'Responsable',
  'Nobody': 'Personne',
  'Due': 'Échéance',
  'Due date': 'Échéance',
  'Due: {date}': 'Échéance : {date}',
  'Due date (optional)': 'Échéance (facultative)',
  'No due date': 'Sans échéance',
  'Due today': 'Pour aujourd’hui',
  'Untitled task': 'Tâche sans titre',

  // Task list and board
  '{count} open task': '{count} tâche ouverte',
  '{count} open tasks': '{count} tâches ouvertes',
  '{count} due today': '{count} pour aujourd’hui',
  'Every task in {name}.': 'Toutes les tâches de l’espace {name}.',
  'Tasks in {name}.': 'Tâches du projet {name}.',
  'This project is unavailable in the active workspace.':
    'Ce projet n’est pas disponible dans l’espace de travail actuel.',
  'View all tasks': 'Voir toutes les tâches',
  'Task view mode': 'Affichage des tâches',
  'List': 'Liste',
  'Kanban': 'Kanban',
  'Task filters': 'Filtres des tâches',
  'All': 'Toutes',
  'Search tasks...': 'Rechercher...',
  'Sort tasks': 'Trier les tâches',
  'No tasks match this filter': 'Aucune tâche ne correspond à ce filtre',
  'No tasks here yet': 'Aucune tâche pour le moment',
  'Clear your search or create a new task.': 'Effacez votre recherche ou créez une tâche.',
  'Create a task to get started.': 'Créez une tâche pour commencer.',
  'Reset filters': 'Effacer les filtres',
  'Loading tasks...': 'Chargement des tâches...',
  'Nothing here yet': 'Rien pour le moment',
  'Drag a card here or mark it complete.': 'Glissez une carte ici ou marquez une tâche comme terminée.',
  'Open as page': 'Ouvrir en pleine page',
  'Open {key} as page': 'Ouvrir {key} en pleine page',
  'Complete {key}': 'Terminer {key}',
  'Moved to {status}': 'Déplacée vers « {status} »',
  'Completed {key}!': '{key} est terminée !',
  'Reopened {key}': '{key} est rouverte',

  // New task
  'New task': 'Nouvelle tâche',
  'Create new task': 'Nouvelle tâche',
  'Log bug report': 'Signaler un bug',
  'Create task': 'Créer la tâche',
  'e.g. Write the welcome email': 'ex. : Rédiger l’e-mail de bienvenue',
  'e.g. Fix OAuth redirect on Safari': 'ex. : Corriger la redirection OAuth sur Safari',
  'Notes (optional)': 'Notes (facultatives)',
  'Details or acceptance criteria...': 'Détails ou critères d’acceptation...',
  'Task {key} created!': 'Tâche {key} créée !',
  'Bug {key} created!': 'Bug {key} créé !',
  'Every task belongs to a project, and {workspace} has none yet.':
    'Chaque tâche appartient à un projet, et {workspace} n’en a pas encore.',

  // One task
  'Task detail drawer': 'Volet de la tâche',
  'Close drawer': 'Fermer le volet',
  'Close detail drawer': 'Fermer le volet',
  'Edit full Notion task page': 'Modifier la page complète de la tâche',
  'Task page content': 'Contenu de la page',
  'Task page outline': 'Plan de la page',
  'Task properties': 'Propriétés de la tâche',
  'Task title': 'Titre de la tâche',
  'Task summary': 'Résumé de la tâche',
  'Task status': 'Statut de la tâche',
  'Task priority': 'Priorité de la tâche',
  'Mark complete': 'Marquer comme terminée',
  'Completed': 'Terminée',
  'Reopen task': 'Rouvrir la tâche',
  'Back to My tasks': 'Retour à mes tâches',
  'Task {key} not found': 'Tâche {key} introuvable',
  'This task was deleted, or it belongs to another workspace.':
    'Cette tâche a été supprimée, ou elle appartient à un autre espace de travail.',
  "Couldn't load the rest of this task.": 'Impossible de charger la suite de cette tâche.',
  'Write headings, checklists, callouts & code with / commands':
    'Ajoutez des titres, listes, encadrés et du code avec /',
  'Type /h1 or /h2 to add sections': 'Tapez /h1 ou /h2 pour ajouter des sections',
  'Not saved': 'Non enregistré',
  "Your text isn't saved yet. {reason}": 'Votre texte n’est pas encore enregistré. {reason}',
  'Change undone. {reason}': 'Modification annulée. {reason}',
  'A task needs a title.': 'Une tâche doit avoir un titre.',
  'Delete task': 'Supprimer la tâche',
  'Delete {key}?': 'Supprimer {key} ?',
  'Deleted {key}': 'Tâche {key} supprimée',
  "“{title}” will be deleted for everyone, with its page, subtasks and comments. You can't undo this.":
    '« {title} » sera supprimée pour tout le monde, avec sa page, ses sous-tâches et ses commentaires. Cette action est définitive.',
  'Subtasks': 'Sous-tâches',
  'New subtask': 'Nouvelle sous-tâche',
  'Add subtask': 'Ajouter la sous-tâche',
  'Add a subtask...': 'Ajouter une sous-tâche...',
  'No subtasks yet.': 'Aucune sous-tâche.',
  'Comment': 'Commentaire',
  'Comments': 'Commentaires',
  'No comments yet. Start a thread below.': 'Aucun commentaire. Écrivez le premier ci-dessous.',
  'Add a comment...': 'Ajouter un commentaire...',
  'Write a comment...': 'Écrire un commentaire...',
  'Post': 'Publier',
  'Edit comment': 'Modifier le commentaire',
  'Delete comment': 'Supprimer le commentaire',
  'Delete this comment?': 'Supprimer ce commentaire ?',
  "It will be deleted for everyone. You can't undo this.":
    'Il sera supprimé pour tout le monde. Cette action est définitive.',

  // Docs
  'Documentation and journal pages': 'Pages de documentation et de journal',
  'Select documentation or journal page': 'Choisir une page de documentation ou de journal',
  'Developer Journal': 'Journal de développement',
  'Project Docs': 'Docs du projet',
  'Journal': 'Journal',
  'Page': 'Page',
  'Add journal entry': 'Ajouter une entrée de journal',
  'New Dev Journal entry': 'Nouvelle entrée de journal',
  'Add doc page': 'Ajouter une page',
  'New documentation page': 'Nouvelle page de documentation',
  'New document': 'Nouveau document',
  'No documentation pages yet': 'Aucune page de documentation',
  'Create first doc': 'Créer le premier doc',
  'Create journal entry': 'Créer une entrée de journal',
  'Document title': 'Titre du document',
  'Untitled page': 'Page sans titre',
  'Page category badge': 'Catégorie de la page',
  'Linked project or task': 'Projet ou tâche associés',
  '{count} word': '{count} mot',
  '{count} words': '{count} mots',
  '{count} min read': '{count} min de lecture',
  'Document outline': 'Plan du document',
  'On this page': 'Sur cette page',
  'Add headings to generate an outline': 'Ajoutez des titres pour créer un plan',
  'Created page “{title}”': 'Page « {title} » créée',
  'Created journal entry “{title}”': 'Entrée de journal « {title} » créée',
  "Couldn't create the page. {reason}": 'La page n’a pas pu être créée. {reason}',
  "Couldn't load the docs.": 'Les docs n’ont pas pu être chargés.',
  "Couldn't load this page.": 'Cette page n’a pas pu être chargée.',
  'Someone deleted this page.': 'Quelqu’un a supprimé cette page.',
  'Delete page': 'Supprimer la page',
  'Delete “{title}”?': 'Supprimer « {title} » ?',
  'Deleted “{title}”': '« {title} » supprimée',
  "The page will be deleted for everyone in the workspace. You can't undo this.":
    'La page sera supprimée pour tout l’espace de travail. Vous ne pourrez pas revenir en arrière.',

  // Two people editing the same doc
  '{name} saved this page while you were editing it.': '{name} a enregistré cette page pendant que vous la modifiiez.',
  'You saved this page in another window while editing it here.':
    'Vous avez enregistré cette page dans une autre fenêtre pendant que vous la modifiiez ici.',
  'Someone else': 'Quelqu’un d’autre',
  'Keeping your version replaces their changes. Using theirs drops what you typed.':
    'Garder votre version remplace ses modifications. Prendre la sienne efface ce que vous avez saisi.',
  'Keep my version': 'Garder ma version',
  'Use their version': 'Prendre sa version',

  // First content of a new doc
  'Getting Started': 'Premiers pas',
  'Engineering Log': 'Journal technique',
  'Dev Journal · {date}': 'Journal de dev · {date}',
  'Untitled RFC {number}': 'RFC sans titre {number}',
  'Draft Note · Live': 'Brouillon · En cours',
  'Today’s Engineering Notes': 'Notes techniques du jour',
  '1. Context & Problem Statement': '1. Contexte et problème à résoudre',

  // Block editor
  'Block formatting': 'Mise en forme des blocs',
  'Basic blocks': 'Blocs de base',
  'Insert block': 'Insérer un bloc',
  'Insert block below': 'Insérer un bloc en dessous',
  'Insert block menu': 'Menu d’insertion de bloc',
  'Move block up': 'Monter le bloc',
  'Move block down': 'Descendre le bloc',
  'Delete block': 'Supprimer le bloc',
  'Delete bullet': 'Supprimer la puce',
  'Delete quote': 'Supprimer la citation',
  'Delete callout': 'Supprimer l’encadré',
  'Delete checklist': 'Supprimer la liste à cocher',
  'Delete code block': 'Supprimer le bloc de code',
  'Delete divider': 'Supprimer le séparateur',
  'Delete task embed': 'Supprimer la tâche liée',
  'Filter blocks (e.g. h1, code, todo)...': 'Filtrer les blocs (ex. : h1, code, todo)...',
  'No blocks match “{query}”': 'Aucun bloc pour « {query} »',
  'Click to add a block, or type {slash} inside any line':
    'Cliquez pour ajouter un bloc, ou tapez {slash} dans une ligne',
  "Type '/' for commands, or start writing...": 'Tapez « / » pour les commandes, ou commencez à écrire...',
  'Heading 1': 'Titre 1',
  'Large section heading': 'Grand titre de section',
  'Heading 2': 'Titre 2',
  'Medium section heading': 'Titre de section moyen',
  'Text': 'Texte',
  'Plain paragraph block': 'Paragraphe simple',
  'Bulleted list': 'Liste à puces',
  'Create a simple bulleted list': 'Créer une liste à puces simple',
  "List item (press Enter for next, '/' for blocks)":
    'Élément de liste (Entrée pour le suivant, « / » pour les blocs)',
  'To-do list': 'Liste à cocher',
  'Track steps with interactive checkboxes': 'Suivre des étapes avec des cases à cocher',
  'To-do item': 'Élément à faire',
  'Add to-do item': 'Ajouter un élément',
  'Callout': 'Encadré',
  'Highlighted security, spec, or context note': 'Mettre une information en avant',
  'Callout title': 'Titre de l’encadré',
  'Write a callout note...': 'Écrivez une note...',
  'Quote': 'Citation',
  'Capture a quote or key excerpt': 'Garder une citation ou un extrait important',
  'Empty quote...': 'Citation vide...',
  'Code': 'Code',
  'Code block': 'Bloc de code',
  'Monospace code snippet with copy': 'Extrait de code avec bouton de copie',
  'Code language': 'Langage du code',
  '// Write or paste code snippet...': '// Écrivez ou collez du code...',
  'Copied code snippet': 'Code copié',
  'Divider': 'Séparateur',
  'Visually divide sections': 'Séparer visuellement les sections',
  'Link task': 'Lier une tâche',
  'Embed a live workspace task or bug': 'Intégrer une tâche ou un bug de l’espace',
  'Choose task': 'Choisir une tâche',
  'Choose linked task': 'Choisir la tâche liée',
  'Choose a task to link': 'Choisissez une tâche à lier',
  'No tasks in this workspace to link yet': 'Aucune tâche à lier dans cet espace',
  "{key} isn't in this workspace": '{key} n’est pas dans cet espace',

  // Calendar
  'Milestones, reviews, and standup schedule for {month}.': 'Étapes, revues et réunions pour {month}.',
  'No events scheduled for this day.': 'Aucun événement prévu ce jour-là.',
  'Add event title...': 'Titre de l’événement...',
  'Event hour': 'Heure de l’événement',
  'Event minute': 'Minute de l’événement',
  'No time': 'Sans heure',
  'Add event': 'Ajouter',
  'Scheduled “{title}”': '« {title} » ajouté au calendrier',

  // Time tracking
  'Live session timer and billable project logs ({duration} total this week).':
    'Chronomètre et temps facturable par projet ({duration} au total cette semaine).',
  'Pause': 'Pause',
  'Resume': 'Reprendre',
  'Log session': 'Enregistrer la session',
  'Billing': 'Facturation',
  'Billable': 'Facturable',
  'Internal': 'Interne',
  'Logged': 'Enregistré',
  'Duration': 'Durée',
  'No time logged in this workspace yet': 'Aucun temps enregistré dans cet espace',
  'Timer resumed': 'Chronomètre relancé',
  'Timer paused': 'Chronomètre en pause',
  'Time session logged!': 'Session enregistrée !',

  // Reports
  'Finished tasks, open bugs and a CSV export of every task.':
    'Tâches terminées, bugs ouverts et export CSV de toutes les tâches.',
  'Finished tasks': 'Tâches terminées',
  'Download CSV': 'Télécharger le CSV',
  'Exported CSV report': 'Rapport CSV exporté',
  "GitHub isn't connected yet.": 'GitHub n’est pas encore connecté.',

  // Illustrations
  'Workspace folder illustration': 'Dessin d’un dossier',
  'Workspace notebook illustration': 'Dessin d’un carnet',
};
