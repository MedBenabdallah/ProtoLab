import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Building2,
  Check,
  Cpu,
  FileCheck2,
  Globe,
  GraduationCap,
  Landmark,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  Upload,
  Users,
  X,
  Zap
} from 'lucide-react';

interface PricingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigateStudio: () => void;
}

type BillingCycle = 'monthly' | 'annual';
type Lang = 'en' | 'fr';
type VerifyMethod = 'email' | 'document';

interface SelectedPlanModal {
  tier: 'pro' | 'classroom' | 'enterprise';
  title: string;
  priceSummary: string;
  details: string[];
}

const COPY = {
  en: {
    backToStudio: 'Back to Studio',
    navBadge: 'PROTOLAB PLANS',
    heroBadge: 'Built for Students, Engineers, Schools & Enterprises',
    heroTitle: 'Hands-On Robotics Labs.',
    heroHighlight: 'Zero Hardware Risk.',
    heroSub:
      'Verified students learn core electronics free with academic proof. Engineers unlock full commercial prototyping, schools get full-featured dynamic classroom cohorts, and enterprises sign predictable fixed-price contracts.',
    monthly: 'Monthly',
    annual: 'Annual',
    saveBadge: 'Save 21%',

    // Tier 1: Solo Verified Student ($0)
    stuSegment: 'B2C • Enrolled Students',
    stuBadge: 'PROOF REQUIRED',
    stuTitle: 'Solo Student',
    stuDesc:
      'Free limited sandbox for high school & university students to practice core circuits and code before labs.',
    stuPrice: '$0',
    stuPriceUnit: '/ month (Free)',
    stuProofNote: 'School/university email or enrollment ID proof required.',
    stuCta: 'Verify Student Status',
    stuFeatures: [
      'Up to 3 active projects in personal sandbox',
      '10 AI Ghost Cursor runs / month',
      'Core 2D circuit + Blockly / C++ / Python editor',
      'Core 3D presets (Smart Barrier & 7-Segment)',
      'Standard shared queue (no classroom/teacher tools)'
    ],

    // Tier 2: Individual & Pro ($19 / $15)
    proSegment: 'Pro • Engineers & Self-Learners',
    proBadge: '7-DAY FREE TRIAL',
    proTitle: 'Individual & Pro',
    proDesc:
      'For hardware engineers, makers, and independent learners needing unlimited AI, full 3D/CAD labs & commercial export.',
    proTrialNote: '7-day free trial, no student status required. Cancel anytime.',
    proCta: 'Start 7-Day Free Trial',
    proFeatures: [
      'Unlimited projects & commercial prototyping rights',
      'Unlimited priority AI Ghost Cursor Copilot',
      'All 5+ 3D Digital Twin labs & live Torque Engine',
      'Full Blockly, C++ (.ino) & MicroPython export',
      'Priority Wokwi & Arduino-CLI simulation containers'
    ],

    // Tier 3: Schools & Universities (Dynamic Classroom)
    b2bSegment: 'B2B • Schools & Universities',
    popularBadge: 'FULL CAMPUS SUITE • B2B',
    b2bTitle: 'Dynamic Classroom',
    b2bDesc:
      'Built for institutions: far richer lab, cohort, and teacher capabilities than free solo student accounts.',
    calcTitle: 'Classroom Estimator',
    classesLabel: 'Classes',
    studentsLabel: 'Students / class',
    totalStudents: 'Seats',
    perStudentMo: '/ student / mo',
    hwSavedLabel: 'Physical lab hardware saved',
    b2bCta: 'Configure Classroom Plan',
    b2bFeatures: [
      'All 5+ advanced 3D robotics labs (Mazes, PID, Arm)',
      '150 AI Ghost Cursor runs / student / month',
      'Teacher dashboard & 1-click assignment push',
      'Live cohort Lint, Build & Torque telemetry',
      'Dedicated isolated simulation micro-containers'
    ],

    // Tier 4: Enterprise & Government (Fixed-Price)
    entSegment: 'B2B / B2G • Enterprises & Gov',
    contractBadge: 'FIXED-PRICE CONTRACT',
    entTitle: 'Enterprise & Gov',
    entDesc:
      'Predictable fixed-price contracts for corporate R&D teams, technical ministries, and national STEM rollouts.',
    entPrice: 'Fixed-Price',
    entPriceSub: 'Custom annual or multi-year contract (from $1,500/mo)',
    entCta: 'Request Fixed Contract',
    entFeatures: [
      'Guaranteed fixed-price corporate or public budget',
      'Private cloud / isolated simulation micro-containers',
      'Custom 3D Digital Twins & proprietary component library',
      'SSO, security SLA & procurement-ready invoicing',
      'Dedicated onboarding workshops & engineering support'
    ],

    // Comparison Callout
    compareNote:
      'Solo Student ($0) gives individual practice with strict caps; Campus Plans unlock the Teacher Dashboard, all 3D robotics labs, and dedicated burst containers for the whole class.',

    // Student Verification Modal
    verifyHeader: 'Academic Proof Verification',
    verifyTitle: 'Unlock Free Solo Student Access',
    verifySub:
      'Confirm enrollment at a school or university to activate your free capped sandbox (3 projects, 10 AI runs/mo).',
    verifyTabEmail: 'School / Univ Email',
    verifyTabDoc: 'Upload Proof ID',
    schoolNameLabel: 'School or University Name',
    schoolNamePlaceholder: 'e.g., ENSIAS / UM5 Rabat / MIT',
    emailLabel: 'Institutional Email (.edu, .ac.ma, .ac.*)',
    emailPlaceholder: 'name@university.ac.ma',
    personalEmailWarn:
      'Personal email domain detected — please use your school email or switch to Upload Proof ID.',
    docLabel: 'Student Card or Enrollment Certificate (PDF / JPG / PNG)',
    docDropText: 'Click to attach student ID or enrollment letter',
    docSampleBtn: 'Use Sample Student Card (Demo)',
    gradYearLabel: 'Expected Graduation Year',
    verifySubmit: 'Verify & Unlock Free Sandbox',
    verifiedTitle: 'Academic Proof Verified!',
    verifiedBadge: 'SOLO STUDENT SANDBOX ACTIVE',
    verifiedSummary:
      '3 active projects • 10 AI Ghost Cursor runs/mo • Core 3D presets unlocked.',
    upgradeHint: 'Need unlimited labs & teacher tools? Ask your school about Dynamic Classroom.',

    // Generic Plan Modal
    modalConfirm: 'Launch ProtoLab Studio',
    modalClose: 'Close Preview',
    modalNote: 'Demo Mode: Instant preview of how this plan provisions a ProtoLab workspace.'
  },
  fr: {
    backToStudio: 'Retour au Studio',
    navBadge: 'OFFRES PROTOLAB',
    heroBadge: 'Conçu pour Étudiants, Ingénieurs, Écoles & Entreprises',
    heroTitle: 'Des Labos Robotiques Complets.',
    heroHighlight: 'Zéro Risque Matériel.',
    heroSub:
      'Les étudiants vérifiés pratiquent gratuitement avec justificatif. Les ingénieurs accèdent au prototypage pro illimité, les écoles débloquent toute la suite pédagogique, et les entreprises signent à prix fixe.',
    monthly: 'Mensuel',
    annual: 'Annuel',
    saveBadge: '-21% Annuel',

    stuSegment: 'B2C • Étudiants Inscrits',
    stuBadge: 'JUSTIFICATIF REQUIS',
    stuTitle: 'Étudiant Solo',
    stuDesc:
      'Bac à sable gratuit et limité pour les lycéens et étudiants souhaitant pratiquer les bases avant les TP.',
    stuPrice: '0 $',
    stuPriceUnit: '/ mois (Gratuit)',
    stuProofNote: 'Email académique ou justificatif de scolarité requis.',
    stuCta: 'Vérifier mon Statut Étudiant',
    stuFeatures: [
      'Jusqu’à 3 projets actifs dans le bac à sable',
      '10 exécutions AI Ghost Cursor / mois',
      'Éditeur Circuit 2D + Blockly / C++ / Python de base',
      'Presets 3D essentiels (Barrière & 7-Segments)',
      'File standard partagée (sans outils classe/enseignant)'
    ],

    proSegment: 'Pro • Ingénieurs & Autodidactes',
    proBadge: 'ESSAI GRATUIT 7 JOURS',
    proTitle: 'Individuel & Pro',
    proDesc:
      'Pour les ingénieurs hardware, makers et autodidactes exigeant l’IA illimitée, toute la CAO 3D et l’usage pro.',
    proTrialNote: 'Essai gratuit 7 jours, aucun statut étudiant requis.',
    proCta: 'Démarrer l’essai 7 jours',
    proFeatures: [
      'Projets illimités & droits de prototypage commercial',
      'AI Ghost Cursor Copilot illimité & prioritaire',
      'Tous les labos Jumeau 3D & Moteur Couple en direct',
      'Export complet Blockly, C++ (.ino) & MicroPython',
      'Conteneurs de simulation Wokwi & Arduino-CLI prioritaires'
    ],

    b2bSegment: 'B2B • Écoles & Universités',
    popularBadge: 'SUITE ÉTABLISSEMENT • B2B',
    b2bTitle: 'Classe Dynamique',
    b2bDesc:
      'Conçu pour les écoles : bien plus complet que le compte solo gratuit avec pilotage enseignant et labos avancés.',
    calcTitle: 'Simulateur École',
    classesLabel: 'Classes',
    studentsLabel: 'Élèves / classe',
    totalStudents: 'Places',
    perStudentMo: '/ élève / mois',
    hwSavedLabel: 'Économie estimée en kits matériels',
    b2bCta: 'Configurer l’offre École',
    b2bFeatures: [
      'Tous les 5+ labos 3D avancés (Labyrinthe, PID, Bras)',
      '150 exécutions AI Ghost Cursor / élève / mois',
      'Tableau de bord enseignant & envoi de TP en 1 clic',
      'Suivi classe temps réel Lint, Build & Couple',
      'Micro-conteneurs de simulation isolés par élève'
    ],

    entSegment: 'B2B / B2G • Entreprises & État',
    contractBadge: 'CONTRAT À PRIX FIXE',
    entTitle: 'Entreprise & Institutionnel',
    entDesc:
      'Contrats prévisibles à prix fixe pour les équipes R&D, ministères techniques et déploiements STEM nationaux.',
    entPrice: 'Prix Fixe',
    entPriceSub: 'Contrat annuel ou pluriannuel (dès 1 500 $/mois)',
    entCta: 'Demander un Contrat Fixe',
    entFeatures: [
      'Budget garanti par contrat à prix fixe sans surprise',
      'Cloud privé / micro-conteneurs de simulation isolés',
      'Jumeaux 3D sur mesure & bibliothèque composants dédiée',
      'SSO, SLA sécurité & facturation marchés publics',
      'Ateliers de déploiement & support ingénierie dédié'
    ],

    compareNote:
      'Étudiant Solo (0 $) offre une pratique individuelle plafonnée ; l’offre École débloque le Tableau de Bord Enseignant, tous les labos 3D et des conteneurs dédiés pour toute la classe.',

    verifyHeader: 'Vérification Académique',
    verifyTitle: 'Activer l’accès gratuit Étudiant Solo',
    verifySub:
      'Confirmez votre inscription dans une école ou université pour débloquer le bac à sable gratuit (3 projets, 10 requêtes IA/mois).',
    verifyTabEmail: 'Email École / Univ',
    verifyTabDoc: 'Justificatif (PDF/Image)',
    schoolNameLabel: 'Nom de l’école ou université',
    schoolNamePlaceholder: 'ex. ENSIAS / UM5 Rabat / EMI',
    emailLabel: 'Email académique (.edu, .ac.ma, etc.)',
    emailPlaceholder: 'prenom.nom@universite.ac.ma',
    personalEmailWarn:
      'Email personnel détecté — utilisez votre email d’établissement ou importez un justificatif.',
    docLabel: 'Carte d’étudiant ou Certificat de scolarité (PDF / JPG / PNG)',
    docDropText: 'Cliquez pour joindre votre carte étudiant ou attestation',
    docSampleBtn: 'Utiliser un justificatif exemple (Démo)',
    gradYearLabel: 'Année de diplomation prévue',
    verifySubmit: 'Vérifier & Activer le Compte Gratuit',
    verifiedTitle: 'Justificatif Académique Validé !',
    verifiedBadge: 'BAC À SABLE ÉTUDIANT ACTIF',
    verifiedSummary:
      '3 projets actifs • 10 exécutions AI Ghost Cursor/mois • Presets 3D essentiels activés.',
    upgradeHint:
      'Besoin de TP illimités et d’outils profs ? Parlez de Classe Dynamique à votre école.',

    modalConfirm: 'Ouvrir ProtoLab Studio',
    modalClose: 'Fermer l’aperçu',
    modalNote: 'Mode Démo : Aperçu instantané de l’activation de ce plan.'
  }
} as const;

const PERSONAL_EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'yahoo.fr',
  'hotmail.com',
  'outlook.com',
  'icloud.com',
  'live.com',
  'proton.me'
];

export const PricingPage: React.FC<PricingPageProps> = ({
  theme,
  onToggleTheme,
  onNavigateStudio
}) => {
  const [lang, setLang] = useState<Lang>('en');
  const [billing, setBilling] = useState<BillingCycle>('annual');
  const [classesCount, setClassesCount] = useState<number>(5);
  const [studentsPerClass, setStudentsPerClass] = useState<number>(30);
  const [selectedModal, setSelectedModal] = useState<SelectedPlanModal | null>(null);

  // Student Proof Verification Modal State
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [verifyMethod, setVerifyMethod] = useState<VerifyMethod>('email');
  const [schoolName, setSchoolName] = useState('');
  const [academicEmail, setAcademicEmail] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [gradYear, setGradYear] = useState('2027');
  const [isStudentVerified, setIsStudentVerified] = useState(false);

  const t = COPY[lang];
  const isLight = theme === 'light';

  // Tier 2: Individual & Pro ($19 monthly, $15 annual -> Save 21%)
  const proPrice = billing === 'annual' ? 15 : 19;

  // Tier 3: Dynamic Classroom ($3.50 -> $2.00 volume-tiered per student/mo)
  const classroomEstimate = useMemo(() => {
    const totalStudents = classesCount * studentsPerClass;
    let unitRate = 3.5;
    if (totalStudents >= 300) unitRate = 2.0;
    else if (totalStudents >= 150) unitRate = 2.5;
    else if (totalStudents >= 60) unitRate = 3.0;

    const effectiveUnit = billing === 'annual' ? +(unitRate * 0.85).toFixed(2) : unitRate;
    const monthlyTotal = Math.round(totalStudents * effectiveUnit);
    const hardwareSaved = totalStudents * 120;

    return {
      totalStudents,
      effectiveUnit,
      monthlyTotal,
      hardwareSaved
    };
  }, [classesCount, studentsPerClass, billing]);

  const emailDomain = academicEmail.includes('@')
    ? academicEmail.split('@')[1].trim().toLowerCase()
    : '';
  const isPersonalEmail = emailDomain !== '' && PERSONAL_EMAIL_DOMAINS.includes(emailDomain);
  const canSubmitVerification =
    schoolName.trim().length >= 2 &&
    ((verifyMethod === 'email' &&
      academicEmail.includes('@') &&
      emailDomain.includes('.') &&
      !isPersonalEmail) ||
      (verifyMethod === 'document' && proofFileName.trim().length > 0));

  const openStudentVerification = () => {
    setIsVerifyOpen(true);
  };

  return (
    <div className="min-h-screen w-full overflow-y-auto bg-slate-50 dark:bg-studio-950 text-slate-900 dark:text-slate-100 transition-colors duration-150">
      {/* Top Studio-Style Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-studio-900/95 backdrop-blur border-b border-slate-200 dark:border-studio-800 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={onNavigateStudio}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-studio-850 dark:hover:bg-studio-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-studio-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.backToStudio}</span>
          </button>

          <button
            onClick={onNavigateStudio}
            className="flex items-center space-x-2 hover:opacity-90 transition-opacity"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 shadow-md shadow-blue-500/20 text-white">
              <Cpu className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight">
              Proto<span className="text-blue-600 dark:text-cyan-400">Lab</span>
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-cyan-950/80 border border-blue-200 dark:border-cyan-700/60 text-blue-700 dark:text-cyan-400 font-medium font-mono">
              V0
            </span>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <span className="hidden md:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400">
            <Sparkles className="w-3 h-3" />
            <span>{t.navBadge}</span>
          </span>

          {/* EN / FR Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-studio-850 p-0.5 rounded-md border border-slate-200 dark:border-studio-700 text-[11px] font-semibold">
            <button
              onClick={() => setLang('en')}
              className={`px-2 py-1 rounded transition-colors ${
                lang === 'en'
                  ? 'bg-white dark:bg-studio-700 text-blue-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLang('fr')}
              className={`px-2 py-1 rounded transition-colors ${
                lang === 'fr'
                  ? 'bg-white dark:bg-studio-700 text-blue-600 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              FR
            </button>
          </div>

          <button
            onClick={onToggleTheme}
            className="p-2 rounded-md bg-slate-100 dark:bg-studio-850 hover:bg-slate-200 dark:hover:bg-studio-800 border border-slate-200 dark:border-studio-700 text-slate-600 dark:text-slate-300 transition-colors"
            title={isLight ? 'Dark Mode' : 'Light Mode'}
          >
            {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11 space-y-9">
        {/* Hero */}
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800/70 text-cyan-700 dark:text-cyan-300 text-xs font-mono font-semibold">
            <Zap className="w-3.5 h-3.5" />
            <span>{t.heroBadge}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            {t.heroTitle}{' '}
            <span className="bg-gradient-to-r from-cyan-500 via-blue-500 to-emerald-500 bg-clip-text text-transparent">
              {t.heroHighlight}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.heroSub}
          </p>

          {/* Monthly / Annual Billing Toggle */}
          <div className="pt-2 flex justify-center">
            <div className="inline-flex items-center bg-slate-200/80 dark:bg-studio-900 p-1 rounded-xl border border-slate-300 dark:border-studio-800">
              <button
                onClick={() => setBilling('monthly')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  billing === 'monthly'
                    ? 'bg-white dark:bg-studio-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.monthly}
              </button>
              <button
                onClick={() => setBilling('annual')}
                className={`flex items-center space-x-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  billing === 'annual'
                    ? 'bg-white dark:bg-studio-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{t.annual}</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  {t.saveBadge}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* 4-Column Business Pricing Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
          {/* TIER 1: Solo Verified Student ($0 Free + Proof Required, Capped) */}
          <div className="flex flex-col justify-between rounded-2xl bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-800 p-5 shadow-sm hover:border-sky-500/60 transition-all">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[10px] font-mono font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
                  {t.stuSegment}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 whitespace-nowrap">
                  {isStudentVerified ? 'VERIFIED' : t.stuBadge}
                </span>
              </div>

              <div className="flex items-center space-x-2.5 mb-2">
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold">{t.stuTitle}</h2>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4 min-h-[48px]">
                {t.stuDesc}
              </p>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-studio-950/80 border border-slate-200 dark:border-studio-800 mb-4">
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {t.stuPrice}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {t.stuPriceUnit}
                  </span>
                </div>
                <p className="text-[11px] text-sky-600 dark:text-sky-400 font-medium mt-1.5 flex items-start space-x-1">
                  <Lock className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>{t.stuProofNote}</span>
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 mb-5">
                {t.stuFeatures.map((feat, idx) => (
                  <li key={feat} className="flex items-start space-x-2">
                    <Check
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        idx === t.stuFeatures.length - 1 ? 'text-amber-500' : 'text-sky-500'
                      }`}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={openStudentVerification}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors shadow-sm flex items-center justify-center space-x-1.5"
            >
              <BadgeCheck className="w-4 h-4" />
              <span>{t.stuCta}</span>
            </button>
          </div>

          {/* TIER 2: Individual & Pro (Engineers & Self-Learners — $19/mo or $15/mo annual) */}
          <div className="flex flex-col justify-between rounded-2xl bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-800 p-5 shadow-sm hover:border-cyan-500/60 transition-all">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[10px] font-mono font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                  {t.proSegment}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 whitespace-nowrap">
                  {t.proBadge}
                </span>
              </div>

              <div className="flex items-center space-x-2.5 mb-2">
                <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold">{t.proTitle}</h2>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4 min-h-[48px]">
                {t.proDesc}
              </p>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-studio-950/80 border border-slate-200 dark:border-studio-800 mb-4">
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    ${proPrice}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    / {lang === 'en' ? 'month' : 'mois'}
                  </span>
                  {billing === 'annual' && (
                    <span className="ml-1.5 text-xs line-through text-slate-400 font-mono">$19</span>
                  )}
                </div>
                <p className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium mt-1.5">
                  {t.proTrialNote}
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 mb-5">
                {t.proFeatures.map((feat) => (
                  <li key={feat} className="flex items-start space-x-2">
                    <Check className="w-4 h-4 text-cyan-500 flex-shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() =>
                setSelectedModal({
                  tier: 'pro',
                  title: t.proTitle,
                  priceSummary: `7-Day Free Trial → $${proPrice}/mo (${billing})`,
                  details: [...t.proFeatures]
                })
              }
              className="w-full py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white transition-colors shadow-sm"
            >
              {t.proCta}
            </button>
          </div>

          {/* TIER 3: B2B Schools & Universities (Dynamic Classroom Pricing — Richer Features) */}
          <div className="relative flex flex-col justify-between rounded-2xl bg-white dark:bg-studio-900 border-2 border-emerald-500 dark:border-emerald-500/80 p-5 shadow-xl shadow-emerald-500/10">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-white text-[9px] font-mono font-bold tracking-wider shadow-md whitespace-nowrap">
              {t.popularBadge}
            </div>

            <div>
              <div className="flex items-center justify-between mb-3 pt-1">
                <span className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  {t.b2bSegment}
                </span>
              </div>

              <div className="flex items-center space-x-2.5 mb-2">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Users className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold">{t.b2bTitle}</h2>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-3 min-h-[48px]">
                {t.b2bDesc}
              </p>

              {/* Dynamic Classroom Pricing Calculator */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-studio-950/90 border border-emerald-200 dark:border-emerald-800/60 mb-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    {t.calcTitle}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300">
                    {classroomEstimate.totalStudents} {t.totalStudents}
                  </span>
                </div>

                {/* Live Calculated Total */}
                <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-studio-800 pb-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-3xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400">
                      ${classroomEstimate.monthlyTotal.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      / {lang === 'en' ? 'mo' : 'mois'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    ${classroomEstimate.effectiveUnit} {t.perStudentMo}
                  </span>
                </div>

                {/* Sliders */}
                <div className="space-y-1.5">
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-0.5">
                      <span className="text-slate-600 dark:text-slate-400">{t.classesLabel}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{classesCount}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={30}
                      value={classesCount}
                      onChange={(e) => setClassesCount(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1.5"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-0.5">
                      <span className="text-slate-600 dark:text-slate-400">{t.studentsLabel}</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {studentsPerClass}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={60}
                      step={5}
                      value={studentsPerClass}
                      onChange={(e) => setStudentsPerClass(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1.5"
                    />
                  </div>
                </div>

                {/* Hardware Savings Callout */}
                <div className="flex items-center justify-between text-[10px] bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2 py-1">
                  <span className="text-emerald-800 dark:text-emerald-300 font-medium">
                    {t.hwSavedLabel}
                  </span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    ${classroomEstimate.hardwareSaved.toLocaleString()}+
                  </span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 mb-5">
                {t.b2bFeatures.map((feat) => (
                  <li key={feat} className="flex items-start space-x-2">
                    <Check className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() =>
                setSelectedModal({
                  tier: 'classroom',
                  title: `${t.b2bTitle} (${classesCount} × ${studentsPerClass})`,
                  priceSummary: `$${classroomEstimate.monthlyTotal.toLocaleString()}/mo • ${classroomEstimate.totalStudents} seats ($${classroomEstimate.effectiveUnit}/student)`,
                  details: [...t.b2bFeatures]
                })
              }
              className="w-full py-2.5 px-3 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white transition-all shadow-md shadow-emerald-500/20"
            >
              {t.b2bCta}
            </button>
          </div>

          {/* TIER 4: B2B / B2G Enterprise & Government (Fixed-Price Contracts, NO GPU cluster claim) */}
          <div className="flex flex-col justify-between rounded-2xl bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-800 p-5 shadow-sm hover:border-indigo-500/60 transition-all">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[10px] font-mono font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                  {t.entSegment}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 whitespace-nowrap">
                  {t.contractBadge}
                </span>
              </div>

              <div className="flex items-center space-x-2.5 mb-2">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Building2 className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold">{t.entTitle}</h2>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4 min-h-[48px]">
                {t.entDesc}
              </p>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-studio-950/80 border border-slate-200 dark:border-studio-800 mb-4">
                <div className="flex items-baseline space-x-2">
                  <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {t.entPrice}
                  </span>
                </div>
                <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-1.5 flex items-start space-x-1">
                  <Landmark className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                  <span>{t.entPriceSub}</span>
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300 mb-5">
                {t.entFeatures.map((feat) => (
                  <li key={feat} className="flex items-start space-x-2">
                    <Check className="w-4 h-4 text-indigo-500 flex-shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() =>
                setSelectedModal({
                  tier: 'enterprise',
                  title: t.entTitle,
                  priceSummary: `${t.entPrice} — ${t.entPriceSub}`,
                  details: [...t.entFeatures]
                })
              }
              className="w-full py-2.5 px-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors shadow-sm"
            >
              {t.entCta}
            </button>
          </div>
        </section>

        {/* Clear Solo Student vs School Campus Differentiation Note */}
        <div className="max-w-4xl mx-auto rounded-xl bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-800 px-4 py-3 flex items-center justify-center space-x-2.5 text-center shadow-sm">
          <GraduationCap className="w-4 h-4 text-emerald-500 flex-shrink-0 hidden sm:block" />
          <p className="text-xs text-slate-600 dark:text-slate-400">{t.compareNote}</p>
        </div>
      </main>

      {/* Student Academic Proof Verification Modal */}
      {isVerifyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 font-bold">
                  {t.verifyHeader}
                </span>
                <h3 className="text-lg font-bold mt-2">
                  {isStudentVerified ? t.verifiedTitle : t.verifyTitle}
                </h3>
                {!isStudentVerified && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.verifySub}
                  </p>
                )}
              </div>
              <button
                onClick={() => setIsVerifyOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-studio-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isStudentVerified ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
                  <div className="flex items-center space-x-2 text-emerald-700 dark:text-emerald-400 text-xs font-mono font-bold">
                    <BadgeCheck className="w-4 h-4" />
                    <span>{t.verifiedBadge}</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {schoolName || 'Verified Institution'} •{' '}
                    {verifyMethod === 'email' ? academicEmail : proofFileName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{t.verifiedSummary}</p>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.upgradeHint}</p>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setIsVerifyOpen(false);
                      onNavigateStudio();
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white shadow-sm"
                  >
                    {t.modalConfirm}
                  </button>
                  <button
                    onClick={() => setIsStudentVerified(false)}
                    className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-studio-800 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-300"
                  >
                    Reset
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Verification Method Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-studio-950 border border-slate-200 dark:border-studio-800">
                  <button
                    type="button"
                    onClick={() => setVerifyMethod('email')}
                    className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                      verifyMethod === 'email'
                        ? 'bg-white dark:bg-studio-800 text-sky-600 dark:text-sky-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{t.verifyTabEmail}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyMethod('document')}
                    className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                      verifyMethod === 'document'
                        ? 'bg-white dark:bg-studio-800 text-sky-600 dark:text-sky-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>{t.verifyTabDoc}</span>
                  </button>
                </div>

                {/* School Name */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.schoolNameLabel}
                  </label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder={t.schoolNamePlaceholder}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-studio-950 border border-slate-300 dark:border-studio-700 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {verifyMethod === 'email' ? (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {t.emailLabel}
                    </label>
                    <input
                      type="email"
                      value={academicEmail}
                      onChange={(e) => setAcademicEmail(e.target.value)}
                      placeholder={t.emailPlaceholder}
                      className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-studio-950 border border-slate-300 dark:border-studio-700 focus:outline-none focus:border-sky-500 font-mono"
                    />
                    {isPersonalEmail && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1.5">
                        {t.personalEmailWarn}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t.docLabel}
                      </label>
                      <label className="flex flex-col items-center justify-center px-4 py-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-studio-700 hover:border-sky-500 cursor-pointer bg-slate-50 dark:bg-studio-950/70 transition-colors">
                        <Upload className="w-5 h-5 text-sky-500 mb-1.5" />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 text-center">
                          {proofFileName || t.docDropText}
                        </span>
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setProofFileName(file.name);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!schoolName.trim()) setSchoolName('ENSIAS • UM5 Rabat');
                          setProofFileName('certificat_scolarite_2026.pdf');
                        }}
                        className="mt-1.5 text-[11px] text-sky-600 dark:text-sky-400 hover:underline font-medium"
                      >
                        {t.docSampleBtn}
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {t.gradYearLabel}
                      </label>
                      <select
                        value={gradYear}
                        onChange={(e) => setGradYear(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-studio-950 border border-slate-300 dark:border-studio-700 focus:outline-none focus:border-sky-500 font-mono"
                      >
                        {['2026', '2027', '2028', '2029', '2030', '2031'].map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex items-center space-x-2 pt-1">
                  <button
                    type="button"
                    disabled={!canSubmitVerification}
                    onClick={() => setIsStudentVerified(true)}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
                      canSubmitVerification
                        ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-sm cursor-pointer'
                        : 'bg-slate-200 dark:bg-studio-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {t.verifySubmit}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsVerifyOpen(false)}
                    className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-studio-800 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-300"
                  >
                    {t.modalClose}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Demo Interactive Plan Activation Modal (Pro, Classroom, Enterprise) */}
      {selectedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 font-bold">
                  ProtoLab Demo Activation
                </span>
                <h3 className="text-lg font-bold mt-2">{selectedModal.title}</h3>
                <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                  {selectedModal.priceSummary}
                </p>
              </div>
              <button
                onClick={() => setSelectedModal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-studio-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-studio-950 border border-slate-200 dark:border-studio-800 space-y-2">
              {selectedModal.details.slice(0, 4).map((d) => (
                <div
                  key={d}
                  className="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-300"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                  <span>{d}</span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-1.5">
              <Globe className="w-3.5 h-3.5 text-cyan-500 flex-shrink-0" />
              <span>{t.modalNote}</span>
            </p>

            <div className="flex items-center space-x-2 pt-1">
              <button
                onClick={() => {
                  setSelectedModal(null);
                  onNavigateStudio();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-sm"
              >
                {t.modalConfirm}
              </button>
              <button
                onClick={() => setSelectedModal(null)}
                className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-studio-800 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-300"
              >
                {t.modalClose}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
