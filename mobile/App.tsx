import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  SafeAreaView,
  ScrollView,
  StatusBar,
  TextInput,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from './firebase';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, User } from 'firebase/auth';
import { doc, setDoc, collection, query, where, onSnapshot, addDoc } from 'firebase/firestore';

type Tab = 'Accueil' | 'Services' | 'Galerie' | 'Commandes' | 'Compte';

const GREEN = '#35e875';
const RED = '#f04444';
const BG = '#080b09';
const PANEL = '#111815';
const MUTED = '#a5b2aa';
const WEBSITE = 'https://hastaproduction.github.io/Hasta-pro/';
const CLIENT_SPACE = 'https://hastaproduction.github.io/Hasta-pro/espace-client.html';
const WHATSAPP = 'https://wa.me/22375962865';
const EMAIL = 'mailto:hastaproduction223@gmail.com';

const tabs: { label: Tab; icon: string }[] = [
  { label: 'Accueil', icon: '⌂' },
  { label: 'Services', icon: '✦' },
  { label: 'Galerie', icon: '▧' },
  { label: 'Commandes', icon: '◷' },
  { label: 'Compte', icon: '◉' },
];

const gallery = [
  { title: 'Design graphique', image: 'realisation-design.jpg', description: 'Affiches et créations visuelles.' },
  { title: 'Intelligence artificielle', image: 'realisation-ia.jpg', description: 'Créations visuelles assistées par IA.' },
  { title: 'Création de logos', image: 'realisation-logo.jpg', description: 'Identités et signatures visuelles.' },
  { title: 'Création musicale', image: 'realisation-musique.jpg', description: 'Projets et créations musicales.' },
  { title: 'Sites web', image: 'realisation-site.jpg', description: 'Conceptions web et projets numériques.' },
  { title: 'Vidéos publicitaires', image: 'realisation-video.jpg', description: 'Aperçus de productions vidéo.' },
].map(item => ({ ...item, uri: `https://raw.githubusercontent.com/hastaproduction/Hasta-pro/main/images/${item.image}` }));

const services = [
  { icon: '✦', title: 'Design graphique', detail: 'Affiches, flyers, logos et identités visuelles.', tag: 'DESIGN' },
  { icon: '▶', title: 'Vidéos publicitaires', detail: 'Des vidéos dynamiques pour valoriser votre activité.', tag: 'VIDÉO' },
  { icon: '♫', title: 'Création musicale', detail: 'Des chansons personnalisées pour vos moments importants.', tag: 'MUSIQUE' },
  { icon: '⌘', title: 'Sites web', detail: 'Des sites modernes pour donner une présence en ligne à vos projets.', tag: 'WEB' },
  { icon: '✧', title: 'Créations IA', detail: 'Images et vidéos créatives assistées par intelligence artificielle.', tag: 'IA' },
];

async function openExternal(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Lien indisponible', 'Impossible d’ouvrir ce lien sur cet appareil.');
  }
}

function ActionButton({
  label,
  onPress,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.action, secondary && styles.actionSecondary]}
    >
      <Text style={[styles.actionText, secondary && styles.actionTextSecondary]}>{label}</Text>
      <Text style={[styles.actionArrow, secondary && styles.actionTextSecondary]}>›</Text>
    </TouchableOpacity>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.sectionHeadingWrap}>
      <View style={styles.sectionAccent} />
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionHeading}>{title}</Text>
        <Text style={styles.muted}>{subtitle}</Text>
      </View>
    </View>
  );
}

function ServiceCard({ item }: { item: (typeof services)[number] }) {
  return (
    <View style={styles.serviceCard}>
      <View style={styles.serviceTop}>
        <View style={styles.iconBox}><Text style={styles.serviceIcon}>{item.icon}</Text></View>
        <Text style={styles.serviceTag}>{item.tag}</Text>
      </View>
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.muted}>{item.detail}</Text>
    </View>
  );
}

function BrandLine() {
  return <View style={styles.brandLine}><View style={styles.greenLine} /><View style={styles.redLine} /></View>;
}

export default function App() {
  const [active, setActive] = useState<Tab>('Accueil');
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [orderService, setOrderService] = useState('Design graphique');
  const [orderDescription, setOrderDescription] = useState('');
  const [orderBusy, setOrderBusy] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => {
    if (!user) {
      setOrders([]);
      setNotifications([]);
      return;
    }

    const ordersQuery = query(collection(db, 'orders'), where('userId', '==', user.uid));
    const notificationsQuery = query(collection(db, 'notifications'), where('userId', '==', user.uid));

    const unsubscribeOrders = onSnapshot(ordersQuery, snapshot => {
      const items = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      items.sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      setOrders(items);
    }, () => setFeedback('Impossible d’actualiser les commandes. Vérifiez les règles Firestore.'));

    const unsubscribeNotifications = onSnapshot(notificationsQuery, snapshot => {
      const items = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      items.sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      setNotifications(items);
    }, () => setFeedback('Impossible d’actualiser les notifications. Vérifiez les règles Firestore.'));

    return () => {
      unsubscribeOrders();
      unsubscribeNotifications();
    };
  }, [user]);

  const submitAuth = async () => {
    if (!authEmail.trim() || !authPassword) { setFeedback('Saisissez votre e-mail et votre mot de passe.'); return; }
    if (authMode === 'register' && !authName.trim()) { setFeedback('Saisissez votre nom complet.'); return; }
    setBusy(true); setFeedback('');
    try {
      if (authMode === 'register') {
        const result = await createUserWithEmailAndPassword(auth, authEmail.trim().toLowerCase(), authPassword);
        await updateProfile(result.user, { displayName: authName.trim() });
        await setDoc(doc(db, 'users', result.user.uid), { uid: result.user.uid, name: authName.trim(), email: authEmail.trim().toLowerCase(), createdAt: new Date().toISOString() });
        setFeedback('Compte créé avec succès.');
      } else { await signInWithEmailAndPassword(auth, authEmail.trim().toLowerCase(), authPassword); setFeedback('Connexion réussie.'); }
      setAuthPassword('');
    } catch (error: any) {
      const messages: Record<string, string> = { 'auth/email-already-in-use': 'Cette adresse possède déjà un compte.', 'auth/invalid-email': 'Adresse e-mail invalide.', 'auth/weak-password': 'Le mot de passe doit contenir au moins 6 caractères.', 'auth/invalid-credential': 'E-mail ou mot de passe incorrect.', 'auth/network-request-failed': 'Connexion Internet impossible.' };
      setFeedback(messages[error?.code] || error?.message || 'Une erreur est survenue.');
    } finally { setBusy(false); }
  };

  const submitOrder = async () => {
    if (!user) { setActive('Compte'); setFeedback('Connectez-vous pour passer une commande.'); return; }
    if (!orderDescription.trim()) { setFeedback('Décrivez votre projet avant de continuer.'); return; }
    setOrderBusy(true); setFeedback('');
    try {
      await addDoc(collection(db, 'orders'), { userId: user.uid, customerName: user.displayName || user.email?.split('@')[0] || 'Client', customerEmail: user.email || '', service: orderService, description: orderDescription.trim(), status: 'Reçue', createdAt: new Date().toISOString() });
      setOrderDescription('');
      setFeedback('Commande enregistrée avec succès.');
    } catch (error: any) { setFeedback(error?.message || 'Commande non enregistrée. Vérifiez les règles Firestore.'); }
    finally { setOrderBusy(false); }
  };

  const renderContent = () => {
    if (active === 'Accueil') {
      return (
        <>
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.liveDot} />
              <Text style={styles.kicker}>STUDIO CRÉATIF • MALI</Text>
            </View>
            <Text style={styles.heroTitle}>HASTA</Text>
            <Text style={styles.heroTitleGreen}>PRODUCTION</Text>
            <Text style={styles.heroSubtitle}>La passion de la créativité.</Text>
            <Text style={styles.heroBody}>
              Transformons vos idées en créations visuelles, audiovisuelles et numériques qui marquent les esprits.
            </Text>
            <ActionButton label="Découvrir nos services" onPress={() => setActive('Services')} />
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setActive('Galerie')}
              style={styles.textButton}
            >
              <Text style={styles.textButtonLabel}>Explorer nos réalisations  →</Text>
            </TouchableOpacity>
            <BrandLine />
            <Text style={styles.heroFoot}>CRÉATIVITÉ · QUALITÉ · INNOVATION</Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}><Text style={styles.statNumber}>05</Text><Text style={styles.statLabel}>DOMAINES</Text></View>
            <View style={styles.statCard}><Text style={styles.statNumber}>∞</Text><Text style={styles.statLabel}>IDÉES</Text></View>
            <View style={styles.statCard}><Text style={styles.statNumber}>223</Text><Text style={styles.statLabel}>MALI</Text></View>
          </View>

          <SectionHeading title="Nos expertises" subtitle="Un seul studio, plusieurs façons de créer." />
          {services.slice(0, 3).map(item => <ServiceCard key={item.title} item={item} />)}
          <ActionButton label="Voir tous les services" secondary onPress={() => setActive('Services')} />

          <View style={styles.contactBanner}>
            <Text style={styles.bannerEyebrow}>UN PROJET EN TÊTE ?</Text>
            <Text style={styles.bannerTitle}>Parlons de votre idée.</Text>
            <Text style={styles.muted}>Contactez notre équipe pour discuter de votre prochaine création.</Text>
            <ActionButton label="Nous contacter sur WhatsApp" onPress={() => openExternal(WHATSAPP)} />
          </View>
        </>
      );
    }

    if (active === 'Services') {
      return (
        <>
          <SectionHeading title="Nos services" subtitle="Des solutions créatives adaptées à vos projets." />
          {services.map(item => <ServiceCard key={item.title} item={item} />)}
          <View style={styles.contactBanner}>
            <Text style={styles.bannerEyebrow}>PASSons À L’ACTION</Text>
            <Text style={styles.bannerTitle}>Quel est votre projet ?</Text>
            <Text style={styles.muted}>Échangeons directement pour définir votre besoin.</Text>
            <ActionButton label="Demander un devis" onPress={() => openExternal(WHATSAPP)} />
          </View>
        </>
      );
    }

    if (active === 'Galerie') {
      return (
        <>
          <SectionHeading title="Nos réalisations" subtitle="Découvrez les créations de HASTA PRODUCTION." />
          <View style={styles.galleryGrid}>
            {gallery.map(item => (
              <View key={item.title} style={styles.galleryCard}>
                <Image
                  source={{ uri: item.uri }}
                  style={styles.galleryImage}
                  resizeMode="cover"
                  accessibilityLabel={item.title}
                />
                <View style={styles.galleryCaption}>
                  <Text style={styles.galleryTitle}>{item.title}</Text>
                  <Text style={styles.muted}>{item.description}</Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={styles.galleryFoot}>D’AUTRES RÉALISATIONS ARRIVERONT BIENTÔT</Text>
        </>
      );
    }

    if (active === 'Commandes') {
      return (
        <>
          <SectionHeading title="Mes commandes" subtitle="Passez une demande et suivez son évolution." />
          {!user ? <View style={styles.emptyPanel}>
            <Text style={styles.cardTitle}>Connexion nécessaire</Text>
            <Text style={styles.muted}>Connectez-vous pour créer et consulter vos commandes.</Text>
            <ActionButton label="Me connecter" onPress={() => setActive('Compte')} />
          </View> : <>
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Nouvelle commande</Text>
              <Text style={styles.fieldLabel}>Service</Text>
              <View style={styles.choiceRow}>
                {services.map(item => <TouchableOpacity key={item.title} onPress={() => setOrderService(item.title)} style={[styles.choice, orderService === item.title && styles.choiceSelected]}><Text style={styles.choiceText}>{item.title}</Text></TouchableOpacity>)}
              </View>
              <Text style={styles.fieldLabel}>Description du projet</Text>
              <TextInput value={orderDescription} onChangeText={setOrderDescription} multiline placeholder="Décrivez votre besoin..." placeholderTextColor="#829087" style={[styles.fieldInput, styles.multiline]} />
              <ActionButton label={orderBusy ? "Enregistrement…" : "Envoyer ma commande"} onPress={submitOrder} />
            </View>
            <Text style={styles.cardTitle}>Historique ({orders.length})</Text>
            {orders.map((item: any) => <View key={item.id} style={styles.serviceCard}>
              <Text style={styles.cardTitle}>{item.service || "Commande"}</Text>
              <Text style={styles.muted}>{item.description || ""}</Text>
              <Text style={styles.orderStatus}>{item.status || "Reçue"}</Text>
            </View>)}
            {!orders.length && <Text style={styles.muted}>Aucune commande pour le moment.</Text>}
          </>}
          {!!feedback && <Text style={styles.feedback}>{feedback}</Text>}
        </>
      );
    }

    return (
      <>
        <SectionHeading title="Mon compte" subtitle="Votre espace client HASTA PRODUCTION." />
        {!user ? <View style={styles.formCard}>
          <View style={styles.modeRow}>
            <TouchableOpacity onPress={() => { setAuthMode('login'); setFeedback(''); }} style={[styles.modeButton, authMode === 'login' && styles.modeActive]}><Text style={styles.modeText}>Connexion</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => { setAuthMode('register'); setFeedback(''); }} style={[styles.modeButton, authMode === 'register' && styles.modeActive]}><Text style={styles.modeText}>Créer un compte</Text></TouchableOpacity>
          </View>
          {authMode === 'register' && <>
            <Text style={styles.fieldLabel}>Nom complet</Text>
            <TextInput value={authName} onChangeText={setAuthName} placeholder="Votre nom" placeholderTextColor="#829087" style={styles.fieldInput} />
          </>}
          <Text style={styles.fieldLabel}>Adresse e-mail</Text>
          <TextInput value={authEmail} onChangeText={setAuthEmail} autoCapitalize="none" keyboardType="email-address" placeholder="exemple@email.com" placeholderTextColor="#829087" style={styles.fieldInput} />
          <Text style={styles.fieldLabel}>Mot de passe</Text>
          <TextInput value={authPassword} onChangeText={setAuthPassword} secureTextEntry placeholder="6 caractères minimum" placeholderTextColor="#829087" style={styles.fieldInput} />
          <ActionButton label={busy ? "Veuillez patienter…" : authMode === 'login' ? "Se connecter" : "Créer mon compte"} onPress={submitAuth} />
          {!!feedback && <Text style={styles.feedback}>{feedback}</Text>}
        </View> : <View style={styles.accountCard}>
          <View style={styles.accountAvatar}><Text style={styles.accountAvatarText}>H</Text></View>
          <Text style={styles.cardTitle}>Bonjour, {user.displayName || user.email}</Text>
          <Text style={styles.muted}>{user.email}</Text>
          <Text style={styles.muted}>Commandes enregistrées : {orders.length}</Text>
          <ActionButton label="Voir mes commandes" onPress={() => setActive('Commandes')} />
          <ActionButton label="Me déconnecter" secondary onPress={() => signOut(auth).then(() => setFeedback('Vous êtes déconnecté.'))} />
          {!!feedback && <Text style={styles.feedback}>{feedback}</Text>}
        </View>}
        <View style={styles.serviceCard}>
          <Text style={styles.cardTitle}>Mes notifications ({notifications.length})</Text>
          {notifications.length === 0 ? (
            <Text style={styles.muted}>Aucune notification pour le moment. Les mises à jour apparaîtront ici automatiquement.</Text>
          ) : notifications.map((item: any) => (
            <View key={item.id} style={{ borderTopWidth: 1, borderTopColor: '#29382e', paddingTop: 10, marginTop: 10 }}>
              <Text style={styles.cardTitle}>{item.service || 'Mise à jour de commande'}</Text>
              <Text style={styles.muted}>{item.message || 'Votre commande a été mise à jour.'}</Text>
              <Text style={styles.orderStatus}>{item.status || 'Information'}</Text>
              <Text style={styles.muted}>{item.read ? 'Lue' : 'Non lue'}</Text>
            </View>
          ))}
        </View>
        <View style={styles.serviceCard}>
          <Text style={styles.cardTitle}>Restons en contact</Text>
          <Text style={styles.muted}>WhatsApp : +223 75 96 28 65</Text>
          <ActionButton label="Écrire sur WhatsApp" onPress={() => openExternal(WHATSAPP)} />
          <ActionButton label="Envoyer un e-mail" secondary onPress={() => openExternal(EMAIL)} />
          <ActionButton label="Visiter notre site web" secondary onPress={() => openExternal(WEBSITE)} />
        </View>
        <Text style={styles.version}>HASTA PRODUCTION · VERSION MOBILE</Text>
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={BG} />
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>HASTA <Text style={{ color: GREEN }}>PRODUCTION</Text></Text>
          <Text style={styles.tagline}>LA PASSION DE LA CRÉATIVITÉ</Text>
        </View>
        <View style={styles.headerBadge}><View style={styles.headerBadgeDot} /><Text style={styles.headerBadgeText}>STUDIO</Text></View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {renderContent()}
        <Text style={styles.footer}>© HASTA PRODUCTION · TOUS DROITS RÉSERVÉS</Text>
      </ScrollView>

      <View style={styles.nav}>
        {tabs.map(tab => {
          const selected = active === tab.label;
          return (
            <TouchableOpacity
              key={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={tab.label}
              onPress={() => setActive(tab.label)}
              activeOpacity={0.75}
              style={styles.navItem}
            >
              <Text style={[styles.navIcon, selected && styles.navIconActive]}>{tab.icon}</Text>
              <Text numberOfLines={1} style={[styles.navText, selected && styles.navTextActive]}>{tab.label}</Text>
              <View style={[styles.navIndicator, selected && styles.navIndicatorActive]} />
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  header: { minHeight: 84, paddingHorizontal: 19, paddingTop: 12, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#202b24' },
  logo: { fontSize: 17, fontWeight: '900', color: '#f4f7f5', letterSpacing: 0.3 },
  tagline: { fontSize: 8, color: '#9aa79e', letterSpacing: 2, marginTop: 4 },
  headerBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#304238', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7 },
  headerBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GREEN },
  headerBadgeText: { color: '#c7d2ca', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  scroll: { padding: 18, paddingBottom: 28 },
  hero: { backgroundColor: '#101914', borderWidth: 1, borderColor: '#2b3b30', borderRadius: 20, padding: 21, marginBottom: 17, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: GREEN },
  kicker: { color: GREEN, fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  heroTitle: { color: '#fff', fontSize: 42, fontWeight: '900', letterSpacing: -1.8, lineHeight: 45, marginTop: 23 },
  heroTitleGreen: { color: GREEN, fontSize: 32, fontWeight: '900', letterSpacing: -1.2, lineHeight: 38 },
  heroSubtitle: { color: '#e7eee9', fontSize: 17, fontWeight: '700', marginTop: 12 },
  heroBody: { color: MUTED, fontSize: 13, lineHeight: 21, marginTop: 12, marginBottom: 10 },
  action: { minHeight: 50, backgroundColor: GREEN, borderRadius: 10, paddingHorizontal: 15, marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionSecondary: { backgroundColor: '#151e18', borderWidth: 1, borderColor: '#3a4b3f' },
  actionText: { color: '#07110a', fontSize: 13, fontWeight: '900' },
  actionTextSecondary: { color: '#f0f5f1' },
  actionArrow: { color: '#07110a', fontSize: 24, fontWeight: '500' },
  textButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 2, marginTop: 4 },
  textButtonLabel: { color: '#d8e4dc', fontSize: 12, fontWeight: '700' },
  brandLine: { height: 3, flexDirection: 'row', marginTop: 18, borderRadius: 3, overflow: 'hidden' },
  greenLine: { flex: 1, backgroundColor: GREEN },
  redLine: { width: '27%', backgroundColor: RED },
  heroFoot: { color: '#829087', fontSize: 8, letterSpacing: 1.7, marginTop: 12 },
  statsRow: { flexDirection: 'row', gap: 9, marginBottom: 26 },
  statCard: { flex: 1, backgroundColor: PANEL, borderWidth: 1, borderColor: '#25332a', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  statNumber: { color: GREEN, fontSize: 22, fontWeight: '900' },
  statLabel: { color: '#8d9b91', fontSize: 8, fontWeight: '800', letterSpacing: 1, marginTop: 3 },
  sectionHeadingWrap: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 8, marginBottom: 15 },
  sectionAccent: { width: 4, height: 36, borderRadius: 3, backgroundColor: GREEN },
  sectionHeading: { color: '#f4f7f5', fontSize: 22, fontWeight: '900', marginBottom: 3 },
  muted: { color: MUTED, fontSize: 12, lineHeight: 19 },
  serviceCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: '#25332a', borderRadius: 14, padding: 16, marginBottom: 11 },
  serviceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  iconBox: { width: 39, height: 39, borderRadius: 11, backgroundColor: '#1a3021', alignItems: 'center', justifyContent: 'center' },
  serviceIcon: { color: GREEN, fontSize: 20, fontWeight: '900' },
  serviceTag: { color: '#90a196', fontSize: 8, fontWeight: '900', letterSpacing: 1.5, borderWidth: 1, borderColor: '#34443a', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  cardTitle: { color: '#f4f7f5', fontSize: 15, fontWeight: '900', marginBottom: 6 },
  contactBanner: { backgroundColor: '#111b14', borderWidth: 1, borderColor: '#304534', borderRadius: 16, padding: 18, marginTop: 20 },
  bannerEyebrow: { color: GREEN, fontSize: 9, fontWeight: '900', letterSpacing: 1.8, marginBottom: 8 },
  bannerTitle: { color: '#fff', fontSize: 21, fontWeight: '900', marginBottom: 7 },
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  galleryCard: { width: '48%', backgroundColor: PANEL, borderWidth: 1, borderColor: '#29382e', borderRadius: 13, overflow: 'hidden', marginBottom: 3 },
  galleryImage: { width: '100%', height: 138, backgroundColor: '#18221b' },
  galleryCaption: { padding: 10 },
  galleryTitle: { color: '#f4f7f5', fontSize: 12, fontWeight: '900', marginBottom: 4 },
  galleryFoot: { color: '#829087', fontSize: 9, textAlign: 'center', letterSpacing: 1.2, marginTop: 16, marginBottom: 8 },
  emptyPanel: { backgroundColor: PANEL, borderWidth: 1, borderColor: '#29382e', borderRadius: 16, padding: 23, alignItems: 'center', marginTop: 4 },
  emptyIconBox: { width: 62, height: 62, borderRadius: 18, backgroundColor: '#1a3021', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  emptyIcon: { color: GREEN, fontSize: 30 },
  note: { color: '#87948b', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 13 },
  accountCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: '#29382e', borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 12 },
  accountAvatar: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#1b3423', borderWidth: 1, borderColor: '#3b6546', alignItems: 'center', justifyContent: 'center', marginBottom: 13 },
  accountAvatarText: { color: GREEN, fontSize: 29, fontWeight: '900' },
  formCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: '#29382e', borderRadius: 16, padding: 17, marginBottom: 14 },
  fieldLabel: { color: '#dce7df', fontSize: 12, fontWeight: '800', marginTop: 13, marginBottom: 7 },
  fieldInput: { minHeight: 48, borderWidth: 1, borderColor: '#34443a', borderRadius: 10, paddingHorizontal: 12, color: '#fff', backgroundColor: '#0b100d', fontSize: 13 },
  multiline: { minHeight: 105, textAlignVertical: 'top', paddingTop: 12 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  modeButton: { flex: 1, padding: 11, borderRadius: 9, borderWidth: 1, borderColor: '#34443a', alignItems: 'center' },
  modeActive: { backgroundColor: '#1b3423', borderColor: GREEN },
  modeText: { color: '#eaf3ec', fontSize: 12, fontWeight: '800' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  choice: { borderWidth: 1, borderColor: '#34443a', borderRadius: 18, paddingHorizontal: 10, paddingVertical: 8 },
  choiceSelected: { borderColor: GREEN, backgroundColor: '#1b3423' },
  choiceText: { color: '#eaf3ec', fontSize: 10 },
  orderStatus: { color: GREEN, fontSize: 11, fontWeight: '900', marginTop: 9 },
  feedback: { color: GREEN, fontSize: 12, lineHeight: 18, marginTop: 12 },
  version: { color: '#718077', textAlign: 'center', fontSize: 9, letterSpacing: 1.4, marginTop: 18 },
  nav: { minHeight: 82, marginBottom: 10, backgroundColor: '#101612', borderTopWidth: 1, borderTopColor: '#253229', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 3, paddingTop: 5, paddingBottom: 8 },
  navItem: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navIcon: { color: '#78877d', fontSize: 19, height: 23 },
  navIconActive: { color: GREEN },
  navText: { color: '#89968d', fontSize: 9, fontWeight: '600' },
  navTextActive: { color: GREEN, fontWeight: '900' },
  navIndicator: { width: 15, height: 2, borderRadius: 2, backgroundColor: 'transparent', marginTop: 2 },
  navIndicatorActive: { width: 24, backgroundColor: GREEN },
  footer: { color: '#66746b', textAlign: 'center', fontSize: 8, letterSpacing: 1, marginTop: 23, marginBottom: 8 },
});
