import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Animated,
  Easing,
  Image,
  ImageBackground,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerX = useRef(new Animated.Value(-320)).current;
  const backdropOpacity = drawerX.interpolate({ inputRange: [-320, 0], outputRange: [0, 1] });

  const openDrawer = () => {
    drawerX.setValue(-320);
    setMenuOpen(true);
    Animated.timing(drawerX, { toValue: 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  };

  const closeDrawer = (afterClose?: () => void) => {
    Animated.timing(drawerX, { toValue: -320, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      setMenuOpen(false);
      if (afterClose) afterClose();
    });
  };

  const navigationHistory = useRef<Tab[]>([]);
  const navigateTo = (next: Tab) => {
    if (next === active) return;
    navigationHistory.current.push(active);
    setActive(next);
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menuOpen) {
        closeDrawer();
        return true;
      }
      const previous = navigationHistory.current.pop();
      if (previous) {
        setActive(previous);
        return true;
      }
      if (active !== 'Accueil') {
        navigateTo('Accueil');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [active, menuOpen]);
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
    if (!user) { navigateTo('Compte'); setFeedback('Connectez-vous pour passer une commande.'); return; }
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
      const completed = orders.filter((item: any) => /termin|livr/i.test(String(item.status || ''))).length;
      const inProgress = orders.filter((item: any) => /cours|traitement|reçue|reçue/i.test(String(item.status || ''))).length;
      const cancelled = orders.filter((item: any) => /annul/i.test(String(item.status || ''))).length;
      const recentOrders = orders.slice(0, 4);
      return (
        <>
          <ImageBackground
            source={{ uri: 'https://raw.githubusercontent.com/hastaproduction/Hasta-pro/main/images/fondo-hasta.jpg' }}
            style={styles.dashboardHero}
            imageStyle={styles.dashboardHeroImage}
          >
            <View style={styles.dashboardHeroShade}>
              <Text style={styles.dashboardEyebrow}>ESPACE CLIENT</Text>
              <Text style={styles.dashboardWelcome}>{user?.displayName ? `Bonjour, ${user.displayName.split(' ')[0]}` : 'Bienvenue,'}</Text>
              <Text style={styles.dashboardBrand}>HASTA PRODUCTION</Text>
              <Text style={styles.dashboardSubtitle}>Gérez vos commandes et suivez vos projets en toute simplicité.</Text>
              <ActionButton label={user ? 'Passer une commande' : 'Me connecter à mon compte'} onPress={() => navigateTo(user ? 'Commandes' : 'Compte')} />
            </View>
          </ImageBackground>

          <View style={styles.dashboardStats}>
            <View style={styles.dashboardStat}><Text style={styles.dashboardStatIcon}>▣</Text><Text style={styles.dashboardStatNumber}>{orders.length}</Text><Text style={styles.dashboardStatLabel}>Total commandes</Text></View>
            <View style={styles.dashboardStat}><Text style={[styles.dashboardStatIcon, { color: '#f5c542' }]}>◷</Text><Text style={styles.dashboardStatNumber}>{inProgress}</Text><Text style={styles.dashboardStatLabel}>En cours</Text></View>
            <View style={styles.dashboardStat}><Text style={styles.dashboardStatIcon}>✓</Text><Text style={styles.dashboardStatNumber}>{completed}</Text><Text style={styles.dashboardStatLabel}>Terminées</Text></View>
            <View style={styles.dashboardStat}><Text style={[styles.dashboardStatIcon, { color: RED }]}>×</Text><Text style={styles.dashboardStatNumber}>{cancelled}</Text><Text style={styles.dashboardStatLabel}>Annulées</Text></View>
          </View>

          <View style={styles.dashboardSectionHeader}>
            <View><Text style={styles.dashboardSectionTitle}>Commandes récentes</Text><Text style={styles.muted}>Suivez l'évolution de vos projets.</Text></View>
            <TouchableOpacity onPress={() => navigateTo('Commandes')} style={styles.viewAllButton}><Text style={styles.viewAllText}>Voir tout  ›</Text></TouchableOpacity>
          </View>
          {!user ? (
            <View style={styles.dashboardEmpty}><Text style={styles.muted}>Connectez-vous pour consulter vos commandes et leur avancement.</Text></View>
          ) : recentOrders.length ? recentOrders.map((item: any, index: number) => {
            const status = String(item.status || 'Reçue');
            const statusColor = /annul/i.test(status) ? RED : /termin|livr/i.test(status) ? GREEN : '#f5c542';
            return (
              <TouchableOpacity key={item.id} style={styles.recentOrder} onPress={() => navigateTo('Commandes')} activeOpacity={0.8}>
                <View style={styles.recentOrderIcon}><Text style={styles.recentOrderIconText}>{index % 2 === 0 ? '▣' : '▤'}</Text></View>
                <View style={styles.recentOrderInfo}>
                  <Text style={styles.recentOrderTitle} numberOfLines={1}>{item.service || 'Commande'}</Text>
                  <Text style={styles.recentOrderDescription} numberOfLines={1}>{item.description || 'Projet HASTA PRODUCTION'}</Text>
                  <Text style={styles.recentOrderDate}>{item.createdAt ? new Date(item.createdAt).toLocaleDateString('fr-FR') : 'Date non précisée'}</Text>
                </View>
                <View style={[styles.statusPill, { borderColor: statusColor }]}><Text style={[styles.statusPillText, { color: statusColor }]}>{status}</Text></View>
              </TouchableOpacity>
            );
          }) : <View style={styles.dashboardEmpty}><Text style={styles.muted}>Aucune commande pour le moment.</Text><ActionButton label="Créer une commande" onPress={() => navigateTo('Commandes')} /></View>}

          <View style={styles.dashboardHelp}>
            <Text style={styles.dashboardHelpTitle}>Besoin d'aide ?</Text>
            <Text style={styles.muted}>Notre équipe est là pour vous accompagner.</Text>
            <ActionButton label="Nous contacter" onPress={() => openExternal(WHATSAPP)} secondary />
          </View>
          <View style={styles.dashboardQuickLinks}>
            <TouchableOpacity onPress={() => navigateTo('Services')}><Text style={styles.dashboardQuickLink}>Nos services  →</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigateTo('Galerie')}><Text style={styles.dashboardQuickLink}>Notre galerie  →</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigateTo('Compte')}><Text style={styles.dashboardQuickLink}>Mon compte  →</Text></TouchableOpacity>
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
            <ActionButton label="Me connecter" onPress={() => navigateTo('Compte')} />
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
          <ActionButton label="Voir mes commandes" onPress={() => navigateTo('Commandes')} />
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
      {/* Fond global partagé ; la photo de bienvenue ci-dessous reste indépendante. */}
      <ImageBackground
        source={{ uri: 'https://raw.githubusercontent.com/hastaproduction/Hasta-pro/main/images/fondo-hasta-global.webp' }}
        style={styles.globalBackground}
        imageStyle={styles.globalBackgroundImage}
        resizeMode="cover"
      />
      <StatusBar barStyle="light-content" backgroundColor={BG} />
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir le menu" onPress={openDrawer} style={styles.menuTrigger}>
          <Text style={styles.menuTriggerIcon}>☰</Text>
        </TouchableOpacity>
        <View style={styles.headerBrand}>
          <Text style={styles.logo}>HASTA <Text style={{ color: GREEN }}>PRODUCTION</Text></Text>
          <Text style={styles.tagline}>LA PASSION DE LA CRÉATIVITÉ</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => navigateTo('Compte')} style={styles.notificationButton}>
            <Text style={styles.notificationIcon}>♧</Text>
            {notifications.filter((item: any) => !item.read).length > 0 && <View style={styles.notificationBadge}><Text style={styles.notificationBadgeText}>{notifications.filter((item: any) => !item.read).length}</Text></View>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigateTo('Compte')} style={styles.headerBadge}><Text style={styles.headerBadgeText}>{user ? 'MON COMPTE' : 'CONNEXION'}  ⌄</Text></TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.canvas}>
          {renderContent()}
          <Text style={styles.footer}>© HASTA PRODUCTION · TOUS DROITS RÉSERVÉS</Text>
        </View>
      </ScrollView>

      {menuOpen && (
        <View style={styles.drawerLayer}>
          <Animated.View style={[styles.drawer, { transform: [{ translateX: drawerX }] }]}>
            <View style={styles.drawerBrandBlock}>
              <Image source={{ uri: 'https://raw.githubusercontent.com/hastaproduction/Hasta-pro/main/images/logo.png' }} style={styles.drawerLogoImage} resizeMode="contain" accessibilityLabel="Logo HASTA PRODUCTION" />
              <Text style={styles.drawerBrandName}>HASTA</Text>
              <Text style={styles.drawerBrandSub}>PRODUCTION</Text>
            </View>
            <Text style={styles.drawerCaption}>MENU DE NAVIGATION</Text>
            {tabs.map(tab => {
              const selected = active === tab.label;
              return (
                <TouchableOpacity
                  key={tab.label}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => closeDrawer(() => navigateTo(tab.label))}
                  activeOpacity={0.8}
                  style={[styles.drawerItem, selected && styles.drawerItemActive]}
                >
                  <Text style={[styles.drawerItemIcon, selected && styles.drawerItemTextActive]}>{tab.icon}</Text>
                  <Text style={[styles.drawerItemText, selected && styles.drawerItemTextActive]}>{tab.label === 'Accueil' ? 'Tableau de bord' : tab.label}</Text>
                </TouchableOpacity>
              );
            })}
            <View style={styles.drawerDivider} />
            <TouchableOpacity style={styles.drawerItem} onPress={() => closeDrawer(() => openExternal(WHATSAPP))}>
              <Text style={styles.drawerItemIcon}>?</Text>
              <Text style={styles.drawerItemText}>Assistance</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.drawerItem} onPress={() => closeDrawer(() => { if (user) signOut(auth); else navigateTo('Compte'); })}>
              <Text style={styles.drawerItemIcon}>↪</Text>
              <Text style={styles.drawerItemText}>{user ? 'Déconnexion' : 'Connexion'}</Text>
            </TouchableOpacity>
            <View style={styles.drawerFooter}><Text style={styles.drawerFooterText}>HASTA PRODUCTION</Text><Text style={styles.drawerFooterSub}>La passion de la créativité</Text></View>
          </Animated.View>
          <Animated.View pointerEvents="box-none" style={[styles.drawerBackdropWrap, { opacity: backdropOpacity }]}>
            <TouchableOpacity style={styles.drawerBackdrop} activeOpacity={1} onPress={() => closeDrawer()} />
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  globalBackground: { position: 'absolute', top: 104, left: 0, right: 0, bottom: 0 },
  globalBackgroundImage: { opacity: 0.48 },
  header: { minHeight: 104, paddingHorizontal: 11, paddingTop: 18, paddingBottom: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#202b24' },
  menuTrigger: { width: 38, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: 5 },
  menuTriggerIcon: { color: '#f4f7f5', fontSize: 25, fontWeight: '500' },
  headerBrand: { flex: 1 },
  drawerLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, flexDirection: 'row' },
  drawerBackdropWrap: { ...StyleSheet.absoluteFillObject, left: 0, zIndex: 1 },
  drawerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.16)' },
  drawer: { position: 'absolute', top: 0, bottom: 0, left: 0, zIndex: 2, width: 276, maxWidth: '84%', backgroundColor: 'rgba(5,7,6,0.86)', borderRightWidth: 1, borderRightColor: 'rgba(53,232,117,0.24)', paddingHorizontal: 15, paddingTop: 22, paddingBottom: 18, elevation: 18, shadowColor: '#000', shadowOffset: { width: 5, height: 0 }, shadowOpacity: 0.3, shadowRadius: 12 },
  drawerBrandBlock: { alignItems: 'center', paddingVertical: 12, marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#202b24' },
  drawerLogoImage: { width: 88, height: 88, marginBottom: 4 },
  drawerBrandName: { color: GREEN, fontSize: 17, fontWeight: '900', letterSpacing: 3 },
  drawerBrandSub: { color: '#aeb8b1', fontSize: 8, letterSpacing: 4, marginTop: 2 },
  drawerCaption: { color: '#78877d', fontSize: 9, fontWeight: '800', letterSpacing: 1.6, marginBottom: 12, marginLeft: 8 },
  drawerItem: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 12, borderRadius: 10, marginBottom: 5 },
  drawerItemActive: { backgroundColor: '#111815', borderWidth: 1, borderColor: '#26382c' },
  drawerItemIcon: { width: 24, color: '#89968d', fontSize: 21, textAlign: 'center' },
  drawerItemText: { color: '#e5ece7', fontSize: 13, fontWeight: '600' },
  drawerItemTextActive: { color: GREEN, fontWeight: '900' },
  drawerDivider: { height: 1, backgroundColor: '#202b24', marginVertical: 12 },
  drawerFooter: { marginTop: 'auto', padding: 12, borderWidth: 1, borderColor: '#26352b', borderRadius: 10 },
  drawerFooterText: { color: GREEN, fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  drawerFooterSub: { color: '#9aa79e', fontSize: 10, marginTop: 5 },
  logo: { fontSize: 14, fontWeight: '900', color: '#f4f7f5', letterSpacing: 0.3 },
  tagline: { fontSize: 7, color: '#9aa79e', letterSpacing: 1.2, marginTop: 4 },
  headerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: '#304238', borderRadius: 20, paddingHorizontal: 7, paddingVertical: 7 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  notificationButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  notificationIcon: { color: '#f4f7f5', fontSize: 23 },
  notificationBadge: { position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: RED, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  notificationBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  dashboardHero: { minHeight: 218, borderRadius: 14, overflow: 'hidden', marginBottom: 14, backgroundColor: '#111815' },
  dashboardHeroImage: { opacity: 0.58 },
  dashboardHeroShade: { flex: 1, minHeight: 218, justifyContent: 'center', padding: 18, backgroundColor: 'rgba(0,0,0,0.48)' },
  dashboardEyebrow: { color: GREEN, fontSize: 9, fontWeight: '900', letterSpacing: 2, marginBottom: 8 },
  dashboardWelcome: { color: '#fff', fontSize: 24, fontWeight: '800' },
  dashboardBrand: { color: GREEN, fontSize: 20, fontWeight: '900', marginTop: 1 },
  dashboardSubtitle: { color: '#e1e8e3', fontSize: 12, lineHeight: 19, marginTop: 9, maxWidth: 280 },
  dashboardStats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 9, marginBottom: 22 },
  dashboardStat: { width: '48.5%', minHeight: 105, backgroundColor: 'rgba(8,11,9,0.94)', borderWidth: 1, borderColor: '#29352d', borderRadius: 12, padding: 12, justifyContent: 'center' },
  dashboardStatIcon: { color: GREEN, fontSize: 19, fontWeight: '900' },
  dashboardStatNumber: { color: '#fff', fontSize: 25, fontWeight: '900', marginTop: 2 },
  dashboardStatLabel: { color: '#c2cbc5', fontSize: 10, marginTop: 2 },
  dashboardSectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 },
  dashboardSectionTitle: { color: '#f4f7f5', fontSize: 18, fontWeight: '900', marginBottom: 3 },
  viewAllButton: { borderWidth: 1, borderColor: '#3b463e', borderRadius: 9, paddingHorizontal: 11, paddingVertical: 9 },
  viewAllText: { color: '#f2f5f3', fontSize: 10, fontWeight: '700' },
  recentOrder: { minHeight: 84, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(8,11,9,0.94)', borderWidth: 1, borderColor: '#29352d', borderRadius: 12, padding: 11, marginBottom: 9, gap: 10 },
  recentOrderIcon: { width: 42, height: 42, borderRadius: 11, backgroundColor: '#10251a', borderWidth: 1, borderColor: '#235035', alignItems: 'center', justifyContent: 'center' },
  recentOrderIconText: { color: GREEN, fontSize: 20 },
  recentOrderInfo: { flex: 1 },
  recentOrderTitle: { color: '#f4f7f5', fontSize: 12, fontWeight: '800' },
  recentOrderDescription: { color: '#c1cbc4', fontSize: 10, marginTop: 4 },
  recentOrderDate: { color: '#839087', fontSize: 9, marginTop: 4 },
  statusPill: { borderWidth: 1, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 5, maxWidth: 86 },
  statusPillText: { fontSize: 9, fontWeight: '800' },
  dashboardEmpty: { backgroundColor: 'rgba(8,11,9,0.94)', borderWidth: 1, borderColor: '#29352d', borderRadius: 12, padding: 16, marginBottom: 12 },
  dashboardHelp: { backgroundColor: 'rgba(8,11,9,0.94)', borderWidth: 1, borderColor: '#29352d', borderRadius: 13, padding: 15, marginTop: 13 },
  dashboardHelpTitle: { color: GREEN, fontSize: 14, fontWeight: '900', marginBottom: 5 },
  dashboardQuickLinks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginTop: 16, marginBottom: 5 },
  dashboardQuickLink: { color: '#cbd8cf', fontSize: 11, fontWeight: '700' },

  headerBadgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: GREEN },
  headerBadgeText: { color: '#c7d2ca', fontSize: 8, fontWeight: '800', letterSpacing: 1.2 },
  scroll: { paddingBottom: 28 },
  mobileCanvasContent: { flexGrow: 1 },
  canvas: { width: '100%', paddingHorizontal: 14, paddingTop: 16, paddingBottom: 24, alignSelf: 'stretch' },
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

  footer: { color: '#66746b', textAlign: 'center', fontSize: 8, letterSpacing: 1, marginTop: 23, marginBottom: 8 },
});
