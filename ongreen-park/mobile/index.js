import React,{useState,useEffect,useRef} from 'react';
import {registerRootComponent} from 'expo';
import {SafeAreaView,StatusBar,ActivityIndicator,Text,View} from 'react-native';
import {WebView} from 'react-native-webview';
import Storage from '@react-native-async-storage/async-storage';
import html from './page';
const server=process.env.EXPO_PUBLIC_PARK_URL;
const key='ongreen-v1';
function App(){
 const [source,setSource]=useState(null),[error,setError]=useState(false);
 const queue=useRef(Promise.resolve());
 useEffect(()=>{if(server){setSource({uri:server});return}Storage.getItem(key).then(value=>setSource({html:html.replace('<script>',()=>'<script>window.initialData='+JSON.stringify(value||'null').replace(/</g,'\\u003c')+';')})).catch(()=>setError(true))},[]);
 return <SafeAreaView style={{flex:1,backgroundColor:'#f3f6f1'}}><StatusBar barStyle="dark-content"/><View style={{flex:1,paddingTop:StatusBar.currentHeight||0}}>
 {error&&<Text>기기 저장소 오류입니다. 앱을 다시 열어 주세요.</Text>}
 {source?<WebView originWhitelist={['*']} source={source} onShouldStartLoadWithRequest={r=>server?r.url.startsWith(server):r.url==='about:blank'||r.url.startsWith('data:text/html')} onMessage={e=>{const value=e.nativeEvent.data;queue.current=queue.current.then(()=>Storage.setItem(key,value)).catch(()=>setError(true))}}/>:!error&&<ActivityIndicator/>}
 </View></SafeAreaView>
}
registerRootComponent(App);
