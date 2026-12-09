import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Linking, SafeAreaView, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { auth, db } from './firebase';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, User } from 'firebase/auth';
import { doc, setDoc, collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps } from 'firebase/app';
import {
  createUserWithEmailAndPassword, getAuth, getReactNativePersistence,
  initializeAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateProfile
} from 'firebase/auth';
import {
  addDoc, collection, doc, getDoc, getDocs, getFirestore, query, setDoc, where
} from 'firebase/firestore';

type Tab = 'Accueil' | 'Services' | 'Portfolio' | 'Commandes' | 'Compte';
type Order = { id: string; customerName?: string; service?: string; description?: string; status?: string; createdAt?: string };

const GREEN = '#35e875';
const RED = '#f04444';
const BG = '#080b09';
const PANEL = '#111815';
const MUTED = '#a5b2aa';
const WEBSITE = 'https://hastaproduction.github.io/Hasta-pro/';
const CLIENT_SPACE = WEBSITE + 'espace-client.html';
const WHATSAPP = 'https://wa.me/22375962865';
const EMAIL = 'mailto:hastaproduction223@gmail.com';

const firebaseConfig = {
  apiKey: 'AIzaSyAuciV82FMNcS8eaTmKoRhW6MaZhbuSeCQ',
  authDomain: 'hasta-production-fe12d.firebaseapp.com',
  projectId: 'hasta-production-fe12d',
  storageBucket: 'hasta-production-fe12d.firebasestorage.app',
  messagingSenderId: '157338257092',
  appId: '1:157338257092:web:ea5f605428fa74a5b1ab91'
};

const firebaseApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
let auth;
try {
  auth = initializeAuth(firebaseApp, { persistence: getReactNativePersistence(AsyncStorage) });
} catch {
  auth = getAuth(firebaseApp);
}
const db = getFirestore(firebaseApp);

const tabs: { label: Tab; icon: string }[] = [
  { label: 'Accueil', icon: '⌂' }, { label: 'Services', icon: '✦' },
  { label: 'Portfolio', icon: '▧' }, { label: 'Commandes', icon: '◷' },
  { label: 'Compte', icon: '◉' }
];
const services = [
  { icon: '✦', title: 'Design graphique', detail: 'Affiches, flyers, logos et identités visuelles.', tag: 'DESIGN' },
  { icon: '▶', title: 'Vidéos publicitaires', detail: 'Des vidéos dynamiques pour valoriser votre activité.', tag: 'VIDÉO' },
  { icon: '♫', title: 'Création musicale', detail: 'Des chansons personnalisées pour vos moments importants.', tag: 'MUSIQUE' },
  { icon: '⌘', title: 'Sites web', detail: 'Des sites modernes pour donner une présence en ligne à vos projets.', tag: 'WEB' },
  { icon: '✧', title: 'Créations IA', detail: 'Images et vidéos créatives assistées par intelligence artificielle.', tag: 'IA' }
];
const orderServices = ['Création de logo','Affiche publicitaire','Vidéo publicitaire','Chanson personnalisée','Création de site web','Création avec intelligence artificielle','Autre service'];

async function openExternal(url: string) {
  try { await Linking.openURL(url); }
  catch { Alert.alert('Lien indisponible', 'Impossible d’ouvrir ce lien sur cet appareil.'); }
}
function ActionButton({ label, onPress, secondary = false, disabled = false }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean;
}) {
  return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress}
    activeOpacity={0.8} style={[styles.action, secondary && styles.actionSecondary, disabled && { opacity: 0.5 }]}>
    <Text style={[styles.actionText, secondary && styles.actionTextSecondary]}>{label}</Text>
    <Text style={[styles.actionArrow, secondary && styles.actionTextSecondary]}>›</Text>
  </TouchableOpacity>;
}
function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return <View style={styles.sectionHeadingWrap}><View style={styles.sectionAccent}/><View style={{flex:1}}>
    <Text style={styles.sectionHeading}>{title}</Text><Text style={styles.muted}>{subtitle}</Text>
  </View></View>;
}
function ServiceCard({ item }: { item: (typeof services)[number] }) {
  return <View style={styles.serviceCard}><View style={styles.serviceTop}>
    <View style={styles.iconBox}><Text style={styles.serviceIcon}>{item.icon}</Text></View>
    <Text style={styles.serviceTag}>{item.tag}</Text></View>
    <Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.muted}>{item.detail}</Text>
  </View>;
}
function Field({ label, value, onChangeText, placeholder, secureTextEntry = false, keyboardType = 'default' }: any) {
  return <View style={styles.fieldWrap}><Text style={styles.fieldLabel}>{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
      placeholderTextColor="#718077" secureTextEntry={secureTextEntry} keyboardType={keyboardType}
      autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
      style={styles.field}/></View>;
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
  const [orderService, setOrderService] = useState('Design graphique');
  const [orderDescription, setOrderDescription] = useState('');
  const [orderBusy, setOrderBusy] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => {
    if (!user) { setOrders([]); return; }
    let activeRequest = true;
    (async () => {
      try {
        const q = query(collection(db, 'orders'), where('userId', '==', user.uid));
        const snapshot = await getDocs(q);
        if (activeRequest) {
          const items = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
          items.sort((a: any, b: any) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
          setOrders(items);
        }
      } catch {
        if (activeRequest) setFeedback('Impossible de charger les commandes. Vérifiez les règles Firestore.');
      }
    })();
    return () => { activeRequest = false; };
  }, [user]);

  const submitAuth = async () => {
    if (!authEmail.trim() || !authPassword) { setFeedback('Saisissez votre e-mail et votre mot de passe.'); return; }
    if (authMode === 'register' && !authName.trim()) { setFeedback('Saisissez votre nom complet.'); return; }
    setBusy(true); setFeedback('');
    try {
      if (authMode === 'register') {
        const result = await createUserWithEmailAndPassword(auth, authEmail.trim(), authPassword);
        await updateProfile(result.user, { displayName: authName.trim() });
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid, name: authName.trim(), email: authEmail.trim(), createdAt: new Date().toISOString()
        });
        setFeedback('Compte créé avec succès.');
      } else {
        await signInWithEmailAndPassword(auth, authEmail.trim(), authPassword);
        setFeedback('Connexion réussie.');
      }
      setAuthPassword('');
    } catch (error: any) {
      const messages: Record<string, string> = {
        'auth/email-already-in-use': 'Cette adresse possède déjà un compte.',
        'auth/invalid-email': 'Adresse e-mail invalide.',
        'auth/weak-password': 'Le mot de passe doit contenir au moins 6 caractères.',
        'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
        'auth/network-request-failed': 'Connexion Internet impossible.'
      };
      setFeedback(messages[error?.code] || error?.message || 'Une erreur est survenue.');
    } finally { setBusy(false); }
  };

  const submitOrder = async () => {
    if (!user) { setActive('Compte'); setFeedback('Connectez-vous pour passer une commande.'); return; }
    if (!orderDescription.trim()) { setFeedback('Décrivez votre projet avant de continuer.'); return; }
    setOrderBusy(true); setFeedback('');
    try {
      await addDoc(collection(db, 'orders'), {
        userId: user.uid, customerName: user.displayName || user.email?.split('@')[0] || 'Client',
        customerEmail: user.email || '', service: orderService, description: orderDescription.trim(),
        status: 'Reçue', createdAt: new Date().toISOString()
      });
      setOrderDescription('');
      const q = query(collection(db, 'orders'), where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      setOrders(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
      setFeedback('Commande enregistrée avec succès.');
    } catch (error: any) {
      setFeedback(error?.message || 'Commande non enregistrée. Vérifiez les règles Firestore.');
    } finally { setOrderBusy(false); }
  };
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [registerMode, setRegisterMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedService, setSelectedService] = useState('');
  const [description, setDescription] = useState('');
  const [orderBusy, setOrderBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => onAuthStateChanged(auth, async currentUser => {
    setUser(currentUser);
    setAuthLoading(false);
    if (!currentUser) { setProfileName(''); setOrders([]); return; }
    setProfileName(currentUser.displayName || currentUser.email?.split('@')[0] || 'Client');
    await loadClientData(currentUser);
  }), []);

  async function loadClientData(currentUser: any) {
    setOrdersLoading(true);
    try {
      const profileSnap = await getDoc(doc(db, 'users', currentUser.uid));
      const savedName = profileSnap.exists() ? profileSnap.data().name : '';
      const name = savedName || currentUser.displayName || currentUser.email?.split('@')[0] || 'Client';
      setProfileName(name);
      const result = await getDocs(query(collection(db, 'orders'), where('userId', '==', currentUser.uid)));
      const list = result.docs.map(item => ({ id: item.id, ...item.data() } as Order));
      list.sort((a,b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      setOrders(list);
      setFeedback('');
    } catch (error: any) {
      setFeedback('Impossible de charger les données. Vérifiez les règles de sécurité Firestore et votre connexion.');
      console.warn('Firebase client data:', error?.code, error?.message);
    } finally { setOrdersLoading(false); }
  }

  async function handleAuth() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) { Alert.alert('Champs requis', 'Saisissez votre adresse e-mail et votre mot de passe.'); return; }
    if (registerMode && !fullName.trim()) { Alert.alert('Nom requis', 'Saisissez votre nom complet.'); return; }
    setAuthBusy(true);
    try {
      if (registerMode) {
        const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(credential.user, { displayName: fullName.trim() });
        await setDoc(doc(db, 'users', credential.user.uid), {
          uid: credential.user.uid, name: fullName.trim(), email: cleanEmail, createdAt: new Date().toISOString()
        });
        setProfileName(fullName.trim());
        Alert.alert('Compte créé', 'Votre compte HASTA PRODUCTION est prêt.');
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
      setPassword('');
    } catch (error: any) {
      const messages: Record<string,string> = {
        'auth/email-already-in-use':'Cette adresse e-mail possède déjà un compte.',
        'auth/invalid-email':'Adresse e-mail invalide.',
        'auth/weak-password':'Le mot de passe doit contenir au moins 6 caractères.',
        'auth/invalid-credential':'Adresse e-mail ou mot de passe incorrect.',
        'auth/network-request-failed':'Connexion Internet impossible. Réessayez.'
      };
      Alert.alert('Connexion Firebase', messages[error?.code] || error?.message || 'Une erreur est survenue.');
    } finally { setAuthBusy(false); }
  }

  async function submitOrder() {
    if (!user) { setActive('Compte'); Alert.alert('Connexion requise', 'Connectez-vous pour envoyer une commande.'); return; }
    if (!selectedService || !description.trim()) { Alert.alert('Commande incomplète', 'Choisissez un service et décrivez votre projet.'); return; }
    setOrderBusy(true);
    try {
      await addDoc(collection(db, 'orders'), {
        userId: user.uid, customerName: profileName,
        customerEmail: user.email || '', service: selectedService,
        description: description.trim(), status: 'Reçue',
        createdAt: new Date().toISOString()
      });
      setDescription(''); setSelectedService('');
      await loadClientData(user);
      Alert.alert('Commande enregistrée', 'Votre demande est enregistrée dans votre espace HASTA PRODUCTION.');
    } catch (error: any) {
      console.warn('Firebase order:', error?.code, error?.message);
      Alert.alert('Enregistrement impossible', 'La commande n’a pas été enregistrée. Vérifiez la connexion et les règles Firestore.');
    } finally { setOrderBusy(false); }
  }

  async function handleLogout() {
    try { await signOut(auth); setActive('Accueil'); }
    catch { Alert.alert('Erreur', 'La déconnexion n’a pas abouti.'); }
  }

  const renderAccount = () => {
    if (authLoading) return <View style={styles.emptyPanel}><ActivityIndicator color={GREEN}/><Text style={styles.muted}>Connexion à Firebase…</Text></View>;
    if (user) return <>
      <View style={styles.accountCard}>
        <View style={styles.accountAvatar}><Text style={styles.accountAvatarText}>H</Text></View>
        <Text style={styles.cardTitle}>Bonjour, {profileName}</Text>
        <Text style={[styles.muted,{textAlign:'center'}]}>{user.email}</Text>
        <View style={styles.profileInfo}><Text style={styles.muted}>Compte client HASTA PRODUCTION</Text><Text style={styles.profileCount}>{orders.length} commande(s)</Text></View>
        <ActionButton label="Actualiser mes informations" secondary onPress={() => loadClientData(user)} disabled={ordersLoading}/>
        <ActionButton label="Me déconnecter" onPress={handleLogout}/>
      </View>
      {feedback ? <Text style={styles.errorText}>{feedback}</Text> : null}
    </>;
    return <View style={styles.formCard}>
      <View style={styles.modeSwitch}>
        <TouchableOpacity onPress={() => setRegisterMode(false)} style={[styles.modeButton,!registerMode && styles.modeButtonActive]}><Text style={[styles.modeText,!registerMode && styles.modeTextActive]}>Se connecter</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => setRegisterMode(true)} style={[styles.modeButton,registerMode && styles.modeButtonActive]}><Text style={[styles.modeText,registerMode && styles.modeTextActive]}>Créer un compte</Text></TouchableOpacity>
      </View>
      {registerMode ? <Field label="Nom complet" value={fullName} onChangeText={setFullName} placeholder="Votre nom complet"/> : null}
      <Field label="Adresse e-mail" value={email} onChangeText={setEmail} placeholder="nom@exemple.com" keyboardType="email-address"/>
      <Field label="Mot de passe" value={password} onChangeText={setPassword} placeholder="Au moins 6 caractères" secureTextEntry/>
      <ActionButton label={authBusy ? 'Patientez…' : registerMode ? 'Créer mon compte' : 'Se connecter'} onPress={handleAuth} disabled={authBusy}/>
      {authBusy ? <ActivityIndicator color={GREEN} style={{marginTop:12}}/> : null}
      <Text style={[styles.muted,{marginTop:13,textAlign:'center'}]}>Les mêmes identifiants fonctionnent sur le site HASTA PRODUCTION.</Text>
    </View>;
  };

  const renderContent = () => {
    if (active === 'Accueil') return <>
      <View style={styles.hero}><View style={styles.heroTop}><View style={styles.liveDot}/><Text style={styles.kicker}>STUDIO CRÉATIF • MALI</Text></View>
        <Text style={styles.heroTitle}>HASTA</Text><Text style={styles.heroTitleGreen}>PRODUCTION</Text>
        <Text style={styles.heroSubtitle}>La passion de la créativité.</Text>
        <Text style={styles.heroBody}>Transformons vos idées en créations visuelles, audiovisuelles et numériques qui marquent les esprits.</Text>
        <ActionButton label="Découvrir nos services" onPress={() => setActive('Services')}/>
        <TouchableOpacity onPress={() => setActive('Portfolio')} style={styles.textButton}><Text style={styles.textButtonLabel}>Explorer nos réalisations  →</Text></TouchableOpacity>
        <View style={styles.brandLine}><View style={styles.greenLine}/><View style={styles.redLine}/></View>
        <Text style={styles.heroFoot}>CRÉATIVITÉ · QUALITÉ · INNOVATION</Text>
      </View>
      <View style={styles.statsRow}><View style={styles.statCard}><Text style={styles.statNumber}>05</Text><Text style={styles.statLabel}>DOMAINES</Text></View>
        <View style={styles.statCard}><Text style={styles.statNumber}>∞</Text><Text style={styles.statLabel}>IDÉES</Text></View>
        <View style={styles.statCard}><Text style={styles.statNumber}>223</Text><Text style={styles.statLabel}>MALI</Text></View></View>
      <SectionHeading title="Nos expertises" subtitle="Un seul studio, plusieurs façons de créer."/>
      {services.slice(0,3).map(item => <ServiceCard key={item.title} item={item}/>)}
      <ActionButton label="Voir tous les services" secondary onPress={() => setActive('Services')}/>
      <View style={styles.contactBanner}><Text style={styles.bannerEyebrow}>UN PROJET EN TÊTE ?</Text><Text style={styles.bannerTitle}>Parlons de votre idée.</Text>
        <Text style={styles.muted}>Contactez notre équipe pour discuter de votre prochaine création.</Text>
        <ActionButton label="Nous contacter sur WhatsApp" onPress={() => openExternal(WHATSAPP)}/></View>
    </>;
    if (active === 'Services') return <><SectionHeading title="Nos services" subtitle="Des solutions créatives adaptées à vos projets."/>
      {services.map(item => <ServiceCard key={item.title} item={item}/>)}
      <View style={styles.contactBanner}><Text style={styles.bannerEyebrow}>PASSons À L’ACTION</Text><Text style={styles.bannerTitle}>Quel est votre projet ?</Text>
        <ActionButton label="Demander un devis" onPress={() => openExternal(WHATSAPP)}/></View></>;
    if (active === 'Portfolio') return <><SectionHeading title="Nos réalisations" subtitle="Un aperçu de l’univers créatif HASTA PRODUCTION."/>
      <View style={styles.emptyPanel}><View style={styles.emptyIconBox}><Text style={styles.emptyIcon}>▧</Text></View>
        <Text style={styles.cardTitle}>La galerie arrive bientôt</Text><Text style={[styles.muted,{textAlign:'center'}]}>Les affiches, vidéos, créations musicales et projets web seront présentés ici.</Text>
        <ActionButton label="Visiter notre site web" onPress={() => openExternal(WEBSITE)}/></View></>;
    if (active === 'Commandes') return <><SectionHeading title="Mes commandes" subtitle="Les demandes enregistrées dans votre compte Firebase."/>
      {!user ? <View style={styles.emptyPanel}><Text style={styles.cardTitle}>Connectez-vous pour continuer</Text>
        <Text style={[styles.muted,{textAlign:'center'}]}>Votre historique de commandes est réservé à votre compte.</Text>
        <ActionButton label="Ouvrir mon compte" onPress={() => setActive('Compte')}/></View> : <>
        <View style={styles.orderForm}><Text style={styles.cardTitle}>Nouvelle commande</Text><Text style={styles.muted}>Choisissez un service et décrivez votre projet.</Text>
          <Text style={styles.fieldLabel}>Service souhaité</Text>
          <View style={styles.serviceChoices}>{orderServices.map(s => <TouchableOpacity key={s} onPress={() => setSelectedService(s)}
            style={[styles.choice,selectedService===s && styles.choiceActive]}><Text style={[styles.choiceText,selectedService===s && styles.choiceTextActive]}>{s}</Text></TouchableOpacity>)}</View>
          <Field label="Description du projet" value={description} onChangeText={setDescription} placeholder="Décrivez votre besoin…"/>
          <ActionButton label={orderBusy ? 'Enregistrement…' : 'Enregistrer ma commande'} onPress={submitOrder} disabled={orderBusy}/>
        </View>
        <View style={styles.orderListHead}><Text style={styles.cardTitle}>Historique ({orders.length})</Text>
          <TouchableOpacity onPress={() => loadClientData(user)}><Text style={styles.refreshText}>Actualiser ↻</Text></TouchableOpacity></View>
        {ordersLoading ? <ActivityIndicator color={GREEN}/> : orders.length ? orders.map(order => <View key={order.id} style={styles.orderCard}>
          <View style={styles.orderCardTop}><Text style={styles.orderService}>{order.service || 'Commande'}</Text><Text style={styles.status}>{order.status || 'Reçue'}</Text></View>
          <Text style={styles.muted}>{order.description || ''}</Text><Text style={styles.orderDate}>{order.createdAt ? new Date(order.createdAt).toLocaleString('fr-FR') : ''}</Text>
        </View>) : <Text style={styles.muted}>Aucune commande pour le moment.</Text>}
        {feedback ? <Text style={styles.errorText}>{feedback}</Text> : null}
      </>}</>;
    return <><SectionHeading title="Mon compte" subtitle="Votre espace client sécurisé HASTA PRODUCTION."/>
      {renderAccount()}
      <View style={styles.serviceCard}><Text style={styles.cardTitle}>Restons en contact</Text><Text style={styles.muted}>WhatsApp : +223 75 96 28 65</Text>
        <ActionButton label="Écrire sur WhatsApp" onPress={() => openExternal(WHATSAPP)}/>
        <ActionButton label="Envoyer un e-mail" secondary onPress={() => openExternal(EMAIL)}/>
        <ActionButton label="Visiter notre site web" secondary onPress={() => openExternal(WEBSITE)}/></View>
      <ActionButton label="Ouvrir l’espace client du site" secondary onPress={() => openExternal(CLIENT_SPACE)}/></>;
  };

  return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" backgroundColor={BG}/>
    <View style={styles.header}><View><Text style={styles.logo}>HASTA <Text style={{color:GREEN}}>PRODUCTION</Text></Text>
      <Text style={styles.tagline}>LA PASSION DE LA CRÉATIVITÉ</Text></View>
      <View style={styles.headerBadge}><View style={styles.headerBadgeDot}/><Text style={styles.headerBadgeText}>{user ? 'CONNECTÉ' : 'STUDIO'}</Text></View></View>
    <ScrollView key={active} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {renderContent()}<Text style={styles.footer}>© HASTA PRODUCTION · TOUS DROITS RÉSERVÉS</Text>
    </ScrollView>
    <View style={styles.nav}>{tabs.map(tab => { const selected=active===tab.label; return <TouchableOpacity key={tab.label}
      accessibilityRole="tab" accessibilityState={{selected}} accessibilityLabel={tab.label} onPress={() => setActive(tab.label)}
      activeOpacity={0.75} style={styles.navItem}><Text style={[styles.navIcon,selected && styles.navIconActive]}>{tab.icon}</Text>
      <Text numberOfLines={1} style={[styles.navText,selected && styles.navTextActive]}>{tab.label}</Text>
      <View style={[styles.navIndicator,selected && styles.navIndicatorActive]}/></TouchableOpacity>; })}</View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:BG}, header:{minHeight:70,paddingHorizontal:19,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#202b24'},
  logo:{fontSize:17,fontWeight:'900',color:'#f4f7f5',letterSpacing:.3},tagline:{fontSize:8,color:'#9aa79e',letterSpacing:2,marginTop:4},
  headerBadge:{flexDirection:'row',alignItems:'center',gap:6,borderWidth:1,borderColor:'#304238',borderRadius:20,paddingHorizontal:10,paddingVertical:7},
  headerBadgeDot:{width:6,height:6,borderRadius:3,backgroundColor:GREEN},headerBadgeText:{color:'#c7d2ca',fontSize:9,fontWeight:'800',letterSpacing:1.2},
  scroll:{padding:18,paddingBottom:28},hero:{backgroundColor:'#101914',borderWidth:1,borderColor:'#2b3b30',borderRadius:20,padding:21,marginBottom:17,overflow:'hidden'},
  heroTop:{flexDirection:'row',alignItems:'center',gap:8},liveDot:{width:7,height:7,borderRadius:4,backgroundColor:GREEN},
  kicker:{color:GREEN,fontSize:9,fontWeight:'900',letterSpacing:2},heroTitle:{color:'#fff',fontSize:42,fontWeight:'900',letterSpacing:-1.8,lineHeight:45,marginTop:23},
  heroTitleGreen:{color:GREEN,fontSize:32,fontWeight:'900',letterSpacing:-1.2,lineHeight:38},heroSubtitle:{color:'#e7eee9',fontSize:17,fontWeight:'700',marginTop:12},
  heroBody:{color:MUTED,fontSize:13,lineHeight:21,marginTop:12,marginBottom:10},action:{minHeight:50,backgroundColor:GREEN,borderRadius:10,paddingHorizontal:15,marginTop:10,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  actionSecondary:{backgroundColor:'#151e18',borderWidth:1,borderColor:'#3a4b3f'},actionText:{color:'#07110a',fontSize:13,fontWeight:'900'},actionTextSecondary:{color:'#f0f5f1'},
  actionArrow:{color:'#07110a',fontSize:24,fontWeight:'500'},textButton:{minHeight:44,justifyContent:'center',alignSelf:'flex-start',paddingHorizontal:2,marginTop:4},
  textButtonLabel:{color:'#d8e4dc',fontSize:12,fontWeight:'700'},brandLine:{height:3,flexDirection:'row',marginTop:18,borderRadius:3,overflow:'hidden'},
  greenLine:{flex:1,backgroundColor:GREEN},redLine:{width:'27%',backgroundColor:RED},heroFoot:{color:'#829087',fontSize:8,letterSpacing:1.7,marginTop:12},
  statsRow:{flexDirection:'row',gap:9,marginBottom:26},statCard:{flex:1,backgroundColor:PANEL,borderWidth:1,borderColor:'#25332a',borderRadius:12,paddingVertical:13,alignItems:'center'},
  statNumber:{color:GREEN,fontSize:22,fontWeight:'900'},statLabel:{color:'#8d9b91',fontSize:8,fontWeight:'800',letterSpacing:1,marginTop:3},
  sectionHeadingWrap:{flexDirection:'row',alignItems:'center',gap:11,marginTop:8,marginBottom:15},sectionAccent:{width:4,height:36,borderRadius:3,backgroundColor:GREEN},
  sectionHeading:{color:'#f4f7f5',fontSize:22,fontWeight:'900',marginBottom:3},muted:{color:MUTED,fontSize:12,lineHeight:19},
  serviceCard:{backgroundColor:PANEL,borderWidth:1,borderColor:'#25332a',borderRadius:14,padding:16,marginBottom:11},
  serviceTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12},iconBox:{width:39,height:39,borderRadius:11,backgroundColor:'#1a3021',alignItems:'center',justifyContent:'center'},
  serviceIcon:{color:GREEN,fontSize:20,fontWeight:'900'},serviceTag:{color:'#90a196',fontSize:8,fontWeight:'900',letterSpacing:1.5,borderWidth:1,borderColor:'#34443a',borderRadius:20,paddingHorizontal:9,paddingVertical:5},
  cardTitle:{color:'#f4f7f5',fontSize:15,fontWeight:'900',marginBottom:6},contactBanner:{backgroundColor:'#111b14',borderWidth:1,borderColor:'#304534',borderRadius:16,padding:18,marginTop:20},
  bannerEyebrow:{color:GREEN,fontSize:9,fontWeight:'900',letterSpacing:1.8,marginBottom:8},bannerTitle:{color:'#fff',fontSize:21,fontWeight:'900',marginBottom:7},
  emptyPanel:{backgroundColor:PANEL,borderWidth:1,borderColor:'#29382e',borderRadius:16,padding:23,alignItems:'center',marginTop:4},emptyIconBox:{width:62,height:62,borderRadius:18,backgroundColor:'#1a3021',alignItems:'center',justifyContent:'center',marginBottom:15},
  emptyIcon:{color:GREEN,fontSize:30},accountCard:{backgroundColor:PANEL,borderWidth:1,borderColor:'#29382e',borderRadius:16,padding:20,alignItems:'center',marginBottom:12},
  accountAvatar:{width:58,height:58,borderRadius:18,backgroundColor:'#1b3423',borderWidth:1,borderColor:'#3b6546',alignItems:'center',justifyContent:'center',marginBottom:13},
  accountAvatarText:{color:GREEN,fontSize:29,fontWeight:'900'},version:{color:'#718077',textAlign:'center',fontSize:9,letterSpacing:1.4,marginTop:18},
  nav:{minHeight:72,backgroundColor:'#101612',borderTopWidth:1,borderTopColor:'#253229',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:3,paddingTop:5,paddingBottom:4},
  navItem:{flex:1,minHeight:58,alignItems:'center',justifyContent:'center',gap:2},navIcon:{color:'#78877d',fontSize:19,height:23},navIconActive:{color:GREEN},
  navText:{color:'#89968d',fontSize:9,fontWeight:'600'},navTextActive:{color:GREEN,fontWeight:'900'},navIndicator:{width:15,height:2,borderRadius:2,backgroundColor:'transparent',marginTop:2},
  navIndicatorActive:{width:24,backgroundColor:GREEN},footer:{color:'#66746b',textAlign:'center',fontSize:8,letterSpacing:1,marginTop:23,marginBottom:8},
  formCard:{backgroundColor:PANEL,borderWidth:1,borderColor:'#29382e',borderRadius:16,padding:17,marginBottom:13},modeSwitch:{flexDirection:'row',backgroundColor:'#080d09',borderRadius:11,padding:4,marginBottom:14},
  modeButton:{flex:1,paddingVertical:11,borderRadius:8,alignItems:'center'},modeButtonActive:{backgroundColor:GREEN},modeText:{color:'#aab9ae',fontSize:11,fontWeight:'800'},modeTextActive:{color:'#07110a'},
  fieldWrap:{marginTop:10},fieldLabel:{color:'#dce8df',fontSize:12,fontWeight:'700',marginBottom:7},field:{minHeight:48,borderWidth:1,borderColor:'#34483a',borderRadius:10,backgroundColor:'#090f0b',color:'#fff',paddingHorizontal:12,fontSize:13},
  profileInfo:{width:'100%',marginTop:16,padding:12,borderRadius:10,backgroundColor:'#0b120d',alignItems:'center'},profileCount:{color:GREEN,fontWeight:'900',marginTop:5},
  errorText:{color:'#ff9a9a',fontSize:11,lineHeight:17,marginVertical:9},orderForm:{backgroundColor:PANEL,borderWidth:1,borderColor:'#29382e',borderRadius:15,padding:15,marginBottom:20},
  serviceChoices:{gap:7,marginTop:8},choice:{padding:11,borderRadius:9,borderWidth:1,borderColor:'#34483a',backgroundColor:'#0a100c'},choiceActive:{borderColor:GREEN,backgroundColor:'#183322'},
  choiceText:{color:'#d1ddd4',fontSize:12},choiceTextActive:{color:GREEN,fontWeight:'800'},orderListHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10},
  refreshText:{color:GREEN,fontSize:12,fontWeight:'800'},orderCard:{padding:14,borderRadius:12,borderWidth:1,borderColor:'#2b4031',backgroundColor:PANEL,marginBottom:10},
  orderCardTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:8},orderService:{color:'#f1fff4',fontSize:13,fontWeight:'900',flex:1},
  status:{color:GREEN,fontSize:10,fontWeight:'900'},orderDate:{color:'#829087',fontSize:10,marginTop:8}
});