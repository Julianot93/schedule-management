# SchedConnect

## Présentation générale, objectifs et fonctionnalités

## 1. Présentation générale

SchedConnect est une plateforme numérique centralisée destinée à
moderniser la gestion et la coordination des activités académiques d'un
établissement d'enseignement.

Elle va au-delà de la simple création d'emplois du temps : elle regroupe
les outils nécessaires à leur planification, leur publication, leur
consultation et leur suivi. Elle vise à améliorer la collaboration entre
les responsables pédagogiques, les enseignants et les étudiants, tout en
favorisant une exploitation technique fiable et continue.

**Positionnement :** SchedConnect est une plateforme intelligente de
gestion et de coordination des activités académiques.

## 2. Objectifs du projet

Les objectifs principaux de SchedConnect sont les suivants :

1.  **Centraliser les informations académiques** liées aux emplois du
    temps, aux enseignants, aux matières, aux salles et aux niveaux.
2.  **Simplifier la planification** des séances et les opérations de
    gestion pédagogique.
3.  **Réduire les erreurs et les conflits** de programmation, notamment
    ceux liés aux disponibilités des enseignants et des salles.
4.  **Faciliter la communication** entre les responsables, les
    enseignants et les étudiants.
5.  **Améliorer l'accès à l'information** grâce à des interfaces
    adaptées aux différents utilisateurs.
6.  **Assurer le suivi des activités pédagogiques**, des publications et
    des modifications.
7.  **Renforcer la disponibilité et la fiabilité** de la plateforme
    grâce à une infrastructure moderne, à la supervision et à
    l'automatisation.

## 3. Fonctionnalités principales

### 3.1. Gestion administrative et planification

Cette partie constitue le cœur fonctionnel de SchedConnect. Elle permet
aux administrateurs et responsables pédagogiques d'organiser les
activités académiques.

Fonctionnalités :

-   Gestion des emplois du temps : création, modification et suppression
    des séances.
-   Gestion des enseignants, des matières et des salles.
-   Gestion des mentions et des niveaux.
-   Gestion des disponibilités des enseignants.
-   Prise en compte des contraintes de planification et prévention des
    conflits.
-   Gestion de différents types de programmation : hebdomadaire,
    semestrielle et partielle.
-   Publication des emplois du temps.
-   Consultation de l'historique des publications.
-   Exportation des emplois du temps au format PDF.

**Objectif :** rendre la planification plus rapide, cohérente, organisée
et fiable.

### 3.2. Application mobile destinée aux enseignants

Une application mobile développée avec React Native est destinée aux
enseignants afin de leur donner accès aux informations pédagogiques qui
les concernent.

Fonctionnalités prévues ou développées selon l'état d'avancement :

-   Consultation de leur emploi du temps.
-   Visualisation des séances à venir.
-   Consultation des informations relatives aux cours.
-   Suivi de leurs activités pédagogiques.
-   Consultation des notifications.
-   Accès aux informations et fonctionnalités liées au suivi des
    séances.

**Objectif :** faciliter l'accès des enseignants à leur planning et
améliorer leur interaction avec la plateforme.

### 3.3. Plateforme publique destinée aux étudiants

La plateforme publique est une interface distincte de l'administration,
synchronisée avec l'API centrale. Elle permet aux étudiants de consulter
les informations académiques sans accéder aux fonctions administratives.

Fonctionnalités :

-   Consultation des emplois du temps hebdomadaires.
-   Filtrage par mention, niveau et type de cours.
-   Consultation de l'historique des emplois du temps.
-   Consultation des annonces.
-   Accès à une rubrique d'aide.
-   Protection de l'accès par un code d'accès lors de la première
    ouverture.

**Objectif :** permettre aux étudiants d'accéder facilement aux emplois
du temps publiés et de prendre connaissance des changements.

### 3.4. Supervision et monitoring

La supervision constitue un axe important de l'évolution technique de
SchedConnect. Elle vise à surveiller le fonctionnement de l'application
et de son infrastructure.

Composants et fonctionnalités envisagés ou intégrés :

-   Collecte des métriques du backend avec Prometheus.
-   Visualisation des indicateurs avec Grafana.
-   Surveillance de la disponibilité de l'API.
-   Suivi des performances et des ressources.
-   Détection des anomalies.
-   Gestion des alertes.
-   Suivi et analyse des incidents.
-   Visualisation de l'état général du système.

**Objectif :** donner aux responsables techniques une meilleure
visibilité sur le fonctionnement de la plateforme et faciliter la
détection et la résolution des problèmes.

## 4. Fonctionnalités complémentaires et pistes d'évolution

Les fonctionnalités suivantes représentent des axes d'amélioration à
distinguer des fonctionnalités déjà opérationnelles :

  -----------------------------------------------------------------------
  Fonctionnalité                      Finalité
  ----------------------------------- -----------------------------------
  Notifications intelligentes         Informer les utilisateurs des
                                      changements de planning et des
                                      annonces importantes.

  Synchronisation automatique         Maintenir la cohérence des données
                                      entre les différentes interfaces.

  Mode hors connexion                 Permettre la poursuite de certaines
                                      opérations sans Internet, puis
                                      synchroniser les données lorsque la
                                      connexion revient.

  Gestion des incidents               Enregistrer, suivre et analyser les
                                      incidents techniques.

  Statistiques académiques            Analyser les séances planifiées et
                                      réalisées.

  Historique et traçabilité           Conserver les opérations et les
                                      modifications importantes.

  Assistance par IA                   Aider à analyser les anomalies et
                                      les incidents, selon les besoins du
                                      projet.
  -----------------------------------------------------------------------

## 5. Architecture technique

SchedConnect repose sur une architecture composée de plusieurs
interfaces, d'un backend centralisé et d'une base de données commune.

### 5.1. Interfaces utilisateurs

-   **Interface d'administration :** développée avec React, elle permet
    la gestion et la planification des activités académiques.
-   **Application mobile des enseignants :** développée avec React
    Native, elle facilite la consultation des informations pédagogiques.
-   **Plateforme publique :** développée avec React, elle permet aux
    étudiants de consulter les emplois du temps et les annonces.

### 5.2. Backend et données

-   **Backend :** ASP.NET Core 8.
-   **Communication :** API REST et SignalR pour les échanges en temps
    réel.
-   **Base de données :** MySQL.
-   **Rôle du backend :** centraliser la logique métier, gérer les accès
    aux données et fournir les services aux différentes interfaces.

### 5.3. Infrastructure et exploitation

Les technologies et pratiques envisagées ou utilisées pour
l'exploitation comprennent :

-   **Docker et Docker Compose :** conteneurisation et orchestration des
    services applicatifs.
-   **GitOps :** gestion déclarative et automatisation du déploiement.
-   **Prometheus :** collecte des métriques.
-   **Grafana :** visualisation et suivi des indicateurs.
-   **Alerting et gestion des incidents :** amélioration de la
    réactivité face aux problèmes.

L'objectif de cette organisation est de séparer les interfaces, les
traitements métier, le stockage et les mécanismes d'exploitation afin de
faciliter la maintenance et l'évolution du système.

## 6. Utilisateurs et responsabilités

  -----------------------------------------------------------------------
  Utilisateur                         Rôle principal
  ----------------------------------- -----------------------------------
  Administrateur                      Gestion globale de la plateforme et
                                      des paramètres.

  Responsable pédagogique             Organisation, gestion et
                                      publication des emplois du temps.

  Enseignant                          Consultation de son planning et
                                      suivi des informations liées à ses
                                      séances.

  Étudiant                            Consultation des emplois du temps
                                      et des annonces publiées.

  Administrateur système / DevOps     Déploiement, supervision,
                                      maintenance et disponibilité de
                                      l'infrastructure.
  -----------------------------------------------------------------------

## 7. Vision et évolution du projet

L'évolution de SchedConnect peut être structurée autour de trois niveaux
de maturité.

### Niveau 1 --- Gestion académique

-   Centralisation des données.
-   Gestion des emplois du temps.
-   Publication et consultation des plannings.
-   Gestion des enseignants, matières, salles et disponibilités.

### Niveau 2 --- Automatisation et connectivité

-   Synchronisation des différentes interfaces.
-   Notifications.
-   Communication en temps réel.
-   Fonctionnement hors connexion et synchronisation au retour du
    réseau.
-   Automatisation des opérations récurrentes.

### Niveau 3 --- Fiabilité et intelligence opérationnelle

-   Déploiement automatisé avec une approche GitOps.
-   Monitoring et alerting.
-   Analyse des incidents.
-   Renforcement de la sécurité.
-   Assistance à l'analyse par des outils d'intelligence artificielle,
    si cette évolution est retenue.

Ces niveaux décrivent une trajectoire d'évolution et ne signifient pas
que toutes les fonctionnalités sont déjà mises en production.

## 8. Intérêt de SchedConnect dans un projet DevOps

SchedConnect constitue un cas concret pour appliquer et démontrer les
pratiques DevOps dans un contexte applicatif réel.

Le travail ne se limite pas au déploiement de l'application. Il peut
également porter sur :

-   L'automatisation des processus de construction, de test et de
    déploiement.
-   La gestion déclarative des déploiements avec GitOps.
-   La conteneurisation des composants.
-   La surveillance de la disponibilité et des performances.
-   La centralisation des métriques et la visualisation des indicateurs.
-   La détection et le traitement des incidents.
-   L'amélioration de la continuité de service, notamment dans le cadre
    du fonctionnement hors connexion.

Cette démarche vise à rendre la plateforme plus fiable, observable,
maintenable et évolutive.

## 9. Description synthétique

SchedConnect est une plateforme numérique centralisée conçue pour
moderniser la gestion des activités académiques. Elle facilite la
planification et la publication des emplois du temps, améliore la
coordination entre les responsables pédagogiques, les enseignants et les
étudiants, et favorise l'accès aux informations académiques.

Grâce à une architecture modulaire et à l'intégration progressive de
pratiques modernes d'automatisation, de supervision et de déploiement,
SchedConnect ambitionne de proposer une expérience utilisateur fiable,
accessible et continue.

------------------------------------------------------------------------

**Note :** ce document présente la vision fonctionnelle et technique de
SchedConnect à partir des éléments définis dans le projet. Les
fonctionnalités indiquées comme « prévues », « envisagées » ou « pistes
d'évolution » doivent être distinguées de celles qui sont effectivement
développées, testées et déployées.
