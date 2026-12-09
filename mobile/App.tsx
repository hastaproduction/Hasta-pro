import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Tab = 'Accueil' | 'Services' | 'Réalisations' | 'Commandes' | 'Compte';

const GREEN = '#35e875';
const RED = '#f04444';
const tabs: Tab[] = ['Accueil', 'Services', 'Réalisations', 'Commandes', 'Compte'];

const services = [
  { icon: '✦', title: 'Design graphique', detail: 'Affiches, logos et créations visuelles.' },
  { icon: '▶', title: 'Vidéos publicitaires', detail: 'Des contenus vidéo pour présenter vos activités.' },
  { icon: '♫', title: 'Création musicale', detail: 'Des chansons personnalisées.' },
  { icon: '⌘', title: 'Sites web', detail: 'Des vitrines numériques pour vos projets.' },
  { icon: '✧', title: 'Créations IA', detail: 'Images et vidéos assistées par intelligence artificielle.' },
];

function Action({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={[styles.action, secondary && styles.actionSecondary]}><Text style={[styles.actionText, secondary && styles.actionTextSecondary]}>{label}</Text></TouchableOpacity>;
}

export default function App() {
  const [active, setActive] = useState<Tab>('Accueil');

  const content = () => {
    if (active === 'Accueil') return <>
      <View style={styles.hero}>
        <Text style={styles.kicker}>STUDIO CRÉATIF • MALI</Text>
        <Text style={styles.heroTitle}>HASTA <Text style={{color:GREEN}}>PRODUCTION</Text></Text>
        <Text style={styles.heroSubtitle}>La passion de la créativité.</Text>
        <Text style={styles.body}>Donnez vie à vos idées avec des créations visuelles, audiovisuelles et numériques.</Text>
        <Action label="Découvrir nos services" onPress={() => setActive('Services')} />
        <Action label="Voir nos réalisations" secondary onPress={() => setActive('Réalisations')} />
        <View style={styles.brandLine}><View style={styles.greenLine}/><View style={styles.redLine}/></View>
      </View>
      <SectionTitle title="Nos domaines de création" subtitle="Des solutions créatives pour vos projets." />
      {services.slice(0,3).map(item => <ServiceCard key={item.title} item={item}/>)}
    </>;
    if (active === 'Services') return <><SectionTitle title="Nos services" subtitle="Explorez nos domaines de création." />{services.map(item => <ServiceCard key={item.title} item={item}/>)}</>;
    if (active === 'Réalisations') return <><SectionTitle title="Nos réalisations" subtitle="Découvrez prochainement notre galerie de créations."/><View style={styles.empty}><Text style={styles.emptyIcon}>▧</Text><Text style={styles.cardTitle}>Galerie en préparation</Text><Text style={styles.muted}>Les visuels et vidéos du portfolio seront intégrés dans cette section.</Text></View></>;
    if (active === 'Commandes') return <><SectionTitle title="Vos commandes" subtitle="Retrouvez ici votre espace de suivi."/><View style={styles.empty}><Text style={styles.emptyIcon}>◷</Text><Text style={styles.cardTitle}>Connectez-vous à votre espace client</Text><Text style={styles.muted}>Le suivi sécurisé des commandes sera relié à Firebase dans la prochaine étape.</Text><Action label="Ouvrir le site HASTA PRODUCTION" onPress={() => setActive('Compte')}/></View></>;
    return <><SectionTitle title="Votre compte" subtitle="Accédez aux services HASTA PRODUCTION."/><View style={styles.card}><Text style={styles.cardTitle}>Espace client</Text><Text style={styles.muted}>La connexion et les données de votre compte seront connectées à Firebase après configuration sécurisée.</Text><Action label="Visiter le site" onPress={() => setActive('Accueil')}/></View><View style={styles.card}><Text style={styles.cardTitle}>Contact</Text><Text style={styles.muted}>Écrivez-nous sur WhatsApp ou consultez notre site web.</Text><Text style={styles.link}>hastaproduction.github.io/Hasta-pro</Text></View></>;
  };

  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="light-content" backgroundColor="#090b0d"/>
    <View style={styles.header}><View><Text style={styles.logo}>HASTA <Text style={{color:GREEN}}>PRODUCTION</Text></Text><Text style={styles.tagline}>LA PASSION DE LA CRÉATIVITÉ</Text></View><View style={styles.statusDot}/></View>
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>{content()}<Text style={styles.footer}>© HASTA PRODUCTION</Text></ScrollView>
    <View style={styles.nav}>{tabs.map(tab => <TouchableOpacity key={tab} accessibilityRole="tab" accessibilityState={{selected:active===tab}} onPress={() => setActive(tab)} style={styles.navItem}><View style={[styles.navMark,active===tab&&styles.navMarkActive]}/><Text numberOfLines={1} style={[styles.navText,active===tab&&styles.navTextActive]}>{tab}</Text></TouchableOpacity>)}</View>
  </SafeAreaView>;
}

function SectionTitle({title,subtitle}:{title:string;subtitle:string}) { return <View style={styles.sectionTitle}><Text style={styles.sectionHeading}>{title}</Text><Text style={styles.muted}>{subtitle}</Text></View>; }
function ServiceCard({item}:{item:{icon:string;title:string;detail:string}}) { return <View style={styles.card}><View style={styles.iconBox}><Text style={styles.icon}>{item.icon}</Text></View><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.muted}>{item.detail}</Text></View>; }

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#090b0d'}, header:{height:68,paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#26302c'},logo:{fontSize:17,fontWeight:'900',color:'#f4f7f5',letterSpacing:.4},tagline:{fontSize:8,color:'#a5afaa',letterSpacing:2,marginTop:3},statusDot:{width:10,height:10,borderRadius:5,backgroundColor:GREEN},scroll:{padding:20,paddingBottom:30},hero:{backgroundColor:'#111817',borderWidth:1,borderColor:'#26302c',borderRadius:18,padding:22,marginBottom:25},kicker:{color:GREEN,fontSize:10,fontWeight:'800',letterSpacing:2},heroTitle:{fontSize:34,fontWeight:'900',color:'#fff',marginTop:15,letterSpacing:-1.4},heroSubtitle:{fontSize:18,color:'#e7eee9',fontWeight:'700',marginTop:8},body:{fontSize:14,color:'#a5afaa',lineHeight:22,marginTop:14,marginBottom:18},action:{backgroundColor:GREEN,borderRadius:9,minHeight:48,justifyContent:'center',alignItems:'center',paddingHorizontal:15,marginTop:10},actionSecondary:{backgroundColor:'transparent',borderWidth:1,borderColor:'#536159'},actionText:{color:'#07110a',fontWeight:'800',fontSize:14},actionTextSecondary:{color:'#f4f7f5'},brandLine:{height:3,flexDirection:'row',marginTop:25,borderRadius:2,overflow:'hidden'},greenLine:{flex:1,backgroundColor:GREEN},redLine:{width:'28%',backgroundColor:RED},sectionTitle:{marginTop:10,marginBottom:16},sectionHeading:{fontSize:24,fontWeight:'900',color:'#f4f7f5',marginBottom:5},card:{backgroundColor:'#111518',borderWidth:1,borderColor:'#26302c',borderRadius:13,padding:18,marginBottom:12},iconBox:{width:40,height:40,borderRadius:10,backgroundColor:'#35e87518',alignItems:'center',justifyContent:'center',marginBottom:12},icon:{color:GREEN,fontSize:20,fontWeight:'800'},cardTitle:{color:'#f4f7f5',fontSize:16,fontWeight:'800',marginBottom:6},muted:{color:'#a5afaa',fontSize:13,lineHeight:20},empty:{backgroundColor:'#111518',borderWidth:1,borderColor:'#26302c',borderRadius:14,padding:22,alignItems:'center'},emptyIcon:{fontSize:34,color:GREEN,marginBottom:12},link:{color:GREEN,fontSize:13,marginTop:8},nav:{height:67,backgroundColor:'#111518',borderTopWidth:1,borderTopColor:'#26302c',flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingHorizontal:4},navItem:{flex:1,alignItems:'center',justifyContent:'center',height:60,gap:6},navMark:{width:18,height:3,borderRadius:2,backgroundColor:'#46534b'},navMarkActive:{backgroundColor:GREEN,width:25},navText:{fontSize:9,color:'#a5afaa'},navTextActive:{color:GREEN,fontWeight:'800'},footer:{color:'#647169',textAlign:'center',fontSize:10,marginTop:20,marginBottom:8}
});
