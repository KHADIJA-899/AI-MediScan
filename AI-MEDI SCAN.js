const ComponentFunction = function() {
  // @section:imports @depends:[]
  const React = require('react');
  const { useState, useEffect, useContext, useMemo, useCallback, useRef } = React;
  const { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, FlatList, Modal, Alert, Platform, StatusBar, ActivityIndicator, Dimensions, Image, KeyboardAvoidingView } = require('react-native');
  const { Ionicons } = require('@react-native-vector-icons/ionicons');
  const { MaterialIcons } = require('@react-native-vector-icons/material-icons');
  const { createBottomTabNavigator } = require('@react-navigation/bottom-tabs');
  const { createStackNavigator } = require('@react-navigation/stack');
  const { useSafeAreaInsets } = require('react-native-safe-area-context');
  const { useCamera } = require('platform-hooks');
  const { useQuery, useMutation } = require('platform-hooks');
  // @end:imports

  // @section:theme @depends:[]
  const primaryColor = '#0891B2';
  const accentColor = '#0E7490';
  const backgroundColor = '#F0F9FF';
  const cardColor = '#FFFFFF';
  const textPrimary = '#1E293B';
  const textSecondary = '#64748B';
  const successColor = '#10B981';
  const errorColor = '#EF4444';
  const warningColor = '#F59E0B';
  const designStyle = 'modern';
  const TAB_MENU_HEIGHT = Platform.OS === 'web' ? 56 : 49;
  const SCROLL_EXTRA_PADDING = 16;
  const WEB_TAB_MENU_PADDING = 90;
  const FAB_SPACING = 16;
  const HEADER_HEIGHT = 64;
  // @end:theme

  // @section:navigation-setup @depends:[]
  const Tab = createBottomTabNavigator();
  const Stack = createStackNavigator();
  // @end:navigation-setup

  // @section:ThemeContext @depends:[theme]
  const ThemeContext = React.createContext({
    theme: { colors: { primary: primaryColor, accent: accentColor, background: backgroundColor, card: cardColor, textPrimary: textPrimary, textSecondary: textSecondary, border: '#E2E8F0', success: successColor, error: errorColor, warning: warningColor } },
  });
  const ThemeProvider = function(props) {
    const lightTheme = useMemo(function() {
      return { colors: { primary: primaryColor, accent: accentColor, background: backgroundColor, card: cardColor, textPrimary: textPrimary, textSecondary: textSecondary, border: '#E2E8F0', success: successColor, error: errorColor, warning: warningColor } };
    }, []);
    const value = useMemo(function() { return { theme: lightTheme }; }, [lightTheme]);
    return React.createElement(ThemeContext.Provider, { value: value }, props.children);
  };
  const useTheme = function() { return useContext(ThemeContext); };
  // @end:ThemeContext

  // @section:fetch-utils @depends:[]
  var openfdaEndpoints = [
    'https://api.fda.gov/drug/label.json'
  ];
  var openaiEndpoints = [
    'https://api.openai.com/v1/chat/completions'
  ];

  function fetchWithTimeout(url, options, timeoutMs) {
    var controller = new AbortController();
    var timer = setTimeout(function() { controller.abort(); }, timeoutMs);
    var opts = Object.assign({}, options, { signal: controller.signal });
    return fetch(url, opts).then(
      function(response) { clearTimeout(timer); return response; },
      function(err) { clearTimeout(timer); throw err; }
    );
  }

  function fetchWithFallback(urls, options, idx) {
    var i = idx || 0;
    return fetchWithTimeout(urls[i], options, 12000).then(
      function(response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response;
      },
      function(err) {
        if (i + 1 < urls.length) return fetchWithFallback(urls, options, i + 1);
        throw err;
      }
    );
  }

  function imageUriToBase64(uri) {
    return fetch(uri).then(function(res) {
      return res.blob();
    }).then(function(blob) {
      return new Promise(function(resolve, reject) {
        if (typeof FileReader !== 'undefined') {
          var reader = new FileReader();
          reader.onloadend = function() { resolve(reader.result); };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        } else {
          resolve(uri);
        }
      });
    });
  }
  // @end:fetch-utils

  // @section:DisclaimerBanner @depends:[theme]
  var DisclaimerBanner = function(props) {
    var theme = props.theme;
    return React.createElement(View, {
      style: { backgroundColor: '#FEF3C7', borderRadius: 10, padding: 14, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: warningColor, flexDirection: 'row', alignItems: 'flex-start' },
      componentId: 'disclaimer-banner'
    },
      React.createElement(MaterialIcons, { name: 'warning', size: 20, color: warningColor, style: { marginRight: 8, marginTop: 1 } }),
      React.createElement(Text, { style: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 18 } },
        'This app provides general medicine information for reference only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a licensed doctor or pharmacist before taking, stopping, or changing any medication.'
      )
    );
  };
  // @end:DisclaimerBanner

  // @section:SectionCard @depends:[theme]
  var SectionCard = function(props) {
    var theme = props.theme;
    var icon = props.icon;
    var label = props.label;
    var content = props.content;
    var accentCol = props.accentCol || primaryColor;
    if (!content || content.trim() === '') return null;
    return React.createElement(View, {
      style: { backgroundColor: cardColor, borderRadius: 14, padding: 16, marginBottom: 14, shadowColor: '#0891B2', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
      componentId: 'section-card-' + label
    },
      React.createElement(View, { style: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 } },
        React.createElement(View, { style: { width: 34, height: 34, borderRadius: 10, backgroundColor: accentCol + '18', alignItems: 'center', justifyContent: 'center', marginRight: 10 } },
          React.createElement(MaterialIcons, { name: icon, size: 20, color: accentCol })
        ),
        React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: textPrimary } }, label)
      ),
      React.createElement(Text, { style: { fontSize: 14, color: textSecondary, lineHeight: 22 } }, content)
    );
  };
  // @end:SectionCard

  // @section:HomeScreen @depends:[ThemeContext,styles]
  var HomeScreen = function(props) {
    var navigation = props.navigation;
    var themeCtx = useTheme();
    var theme = themeCtx.theme;
    var insets = useSafeAreaInsets();
    var scrollBottomPadding = Platform.OS === 'web' ? WEB_TAB_MENU_PADDING : (TAB_MENU_HEIGHT + insets.bottom + SCROLL_EXTRA_PADDING);

    return React.createElement(View, { style: { flex: 1, backgroundColor: theme.colors.background } },
      React.createElement(StatusBar, { backgroundColor: primaryColor, barStyle: 'light-content' }),
      React.createElement(View, {
        style: { backgroundColor: primaryColor, paddingTop: insets.top + 16, paddingBottom: 32, paddingHorizontal: 24, alignItems: 'center' },
        componentId: 'home-header'
      },
        React.createElement(View, { style: { width: 72, height: 72, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 } },
          React.createElement(MaterialIcons, { name: 'medication', size: 40, color: '#FFFFFF' })
        ),
        React.createElement(Text, { style: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 }, componentId: 'home-app-name' }, 'MediScan'),
        React.createElement(Text, { style: { fontSize: 14, color: 'rgba(255,255,255,0.82)', marginTop: 6, textAlign: 'center' }, componentId: 'home-tagline' }, 'Your pocket pharmacist reference tool')
      ),
      React.createElement(ScrollView, {
        style: { flex: 1 },
        contentContainerStyle: { paddingTop: 28, paddingHorizontal: 20, paddingBottom: scrollBottomPadding }
      },
        React.createElement(TouchableOpacity, {
          onPress: function() { navigation.push('ScanScreen'); },
          style: { backgroundColor: primaryColor, borderRadius: 18, paddingVertical: 22, paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 16, shadowColor: primaryColor, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 8 },
          componentId: 'home-scan-btn'
        },
          React.createElement(Ionicons, { name: 'camera', size: 28, color: '#FFFFFF' }),
          React.createElement(View, { style: { marginLeft: 14 } },
            React.createElement(Text, { style: { fontSize: 19, fontWeight: '800', color: '#FFFFFF' } }, 'Scan Medicine'),
            React.createElement(Text, { style: { fontSize: 12, color: 'rgba(255,255,255,0.80)', marginTop: 2 } }, 'Point camera at label or box')
          )
        ),
        React.createElement(View, { style: { flexDirection: 'row', gap: 12, marginBottom: 24 } },
          React.createElement(TouchableOpacity, {
            onPress: function() { navigation.push('ManualSearchScreen'); },
            style: { flex: 1, backgroundColor: cardColor, borderRadius: 14, paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: primaryColor + '30', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
            componentId: 'home-search-btn'
          },
            React.createElement(Ionicons, { name: 'search', size: 22, color: primaryColor }),
            React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: primaryColor, marginLeft: 8 } }, 'Manual Search')
          ),
          React.createElement(TouchableOpacity, {
            onPress: function() { navigation.navigate('History'); },
            style: { flex: 1, backgroundColor: cardColor, borderRadius: 14, paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: accentColor + '30', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
            componentId: 'home-history-btn'
          },
            React.createElement(Ionicons, { name: 'time', size: 22, color: accentColor }),
            React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: accentColor, marginLeft: 8 } }, 'My History')
          )
        ),
        React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: textPrimary, marginBottom: 12 }, componentId: 'home-how-title' }, 'How It Works'),
        React.createElement(View, { style: { backgroundColor: cardColor, borderRadius: 16, padding: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 } },
          ['Point camera at medicine box or label', 'AI reads and extracts the medicine name', 'View full dosage, uses and safety info', 'Save to history for quick future reference'].map(function(step, index) {
            return React.createElement(View, { key: String(index), style: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: index < 3 ? 14 : 0 } },
              React.createElement(View, { style: { width: 28, height: 28, borderRadius: 14, backgroundColor: primaryColor, alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 1 } },
                React.createElement(Text, { style: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' } }, String(index + 1))
              ),
              React.createElement(Text, { style: { flex: 1, fontSize: 14, color: textSecondary, lineHeight: 22 } }, step)
            );
          })
        ),
        React.createElement(View, { style: { marginTop: 20, backgroundColor: '#FEF3C7', borderRadius: 12, padding: 14, borderLeftWidth: 3, borderLeftColor: warningColor, flexDirection: 'row', alignItems: 'flex-start' } },
          React.createElement(MaterialIcons, { name: 'info', size: 18, color: '#92400E', style: { marginRight: 8, marginTop: 1 } }),
          React.createElement(Text, { style: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 18 } }, 'For reference only. Not a substitute for professional medical advice. Always consult a doctor or pharmacist.')
        )
      )
    );
  };
  // @end:HomeScreen

  // @section:ScanScreen-state @depends:[ThemeContext]
  var useScanScreenState = function() {
    var themeCtx = useTheme();
    var theme = themeCtx.theme;
    var processingState = useState(false);
    var processing = processingState[0];
    var setProcessing = processingState[1];
    var statusState = useState('idle');
    var status = statusState[0];
    var setStatus = statusState[1];
    var statusMsgState = useState('');
    var statusMsg = statusMsgState[0];
    var setStatusMsg = statusMsgState[1];
    var errorState = useState(null);
    var scanError = errorState[0];
    var setScanError = errorState[1];
    return { theme: theme, processing: processing, setProcessing: setProcessing, status: status, setStatus: setStatus, statusMsg: statusMsg, setStatusMsg: setStatusMsg, scanError: scanError, setScanError: setScanError };
  };
  // @end:ScanScreen-state

  // @section:ScanScreen @depends:[ScanScreen-state,fetch-utils,ThemeContext,styles]
  var ScanScreen = function(props) {
    var navigation = props.navigation;
    var state = useScanScreenState();
    var insets = useSafeAreaInsets();
    var cameraHook = useCamera();
    var cameraPhoto = cameraHook.photo;
    var takePhoto = cameraHook.takePhoto;
    var pickImage = cameraHook.pickImage;
    var cameraError = cameraHook.error;

    var runOcrAndLookup = useCallback(function(photoUri) {
      state.setProcessing(true);
      state.setScanError(null);
      state.setStatus('ocr');
      state.setStatusMsg('Extracting text from image…');

      imageUriToBase64(photoUri).then(
        function(base64DataUrl) {
          var imageContent;
          if (typeof base64DataUrl === 'string' && base64DataUrl.startsWith('data:')) {
            imageContent = { type: 'image_url', image_url: { url: base64DataUrl, detail: 'low' } };
          } else {
            imageContent = { type: 'image_url', image_url: { url: photoUri, detail: 'low' } };
          }
          var body = JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'user',
                content: [
                  imageContent,
                  { type: 'text', text: 'This is a photo of a medicine/drug label or packaging. Identify the primary brand name and generic name of the medicine. Respond with ONLY a JSON object in this format: {"brand_name":"...","generic_name":"...","confidence":"high|medium|low"}. If you cannot identify a medicine name, set confidence to "low" and use your best guess.' }
                ]
              }
            ],
            max_tokens: 150,
            temperature: 0
          });
          return fetchWithFallback(openaiEndpoints, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + AppSecrets.OPENAI_API_KEY },
            body: body
          });
        },
        function(err) { throw new Error('image-convert-failed'); }
      ).then(
        function(response) { return response.json(); },
        function(err) { throw err; }
      ).then(
        function(data) {
          var content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
          if (!content) throw new Error('no-content');
          var parsed;
          try {
            var jsonMatch = content.match(/\{[\s\S]*\}/);
            parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
          } catch (e) { parsed = null; }
          if (!parsed || !parsed.brand_name) throw new Error('parse-failed');
          var medicineName = parsed.brand_name || parsed.generic_name || '';
          var genericName = parsed.generic_name || '';
          var confidence = parsed.confidence || 'medium';
          if (confidence === 'low' || !medicineName) {
            state.setProcessing(false);
            navigation.replace('ManualSearchScreen', { ocrSuggestion: medicineName, fromScan: true });
            return;
          }
          state.setStatus('lookup');
          state.setStatusMsg('Looking up medicine information…');
          var searchQuery = 'openfda.brand_name:"' + medicineName + '"';
          var fdaUrl = openfdaEndpoints[0] + '?search=' + encodeURIComponent(searchQuery) + '&limit=1';
          return fetchWithTimeout(fdaUrl, {}, 12000).then(
            function(r) { clearTimeout(0); return r; },
            function(e) { throw e; }
          ).then(
            function(r) { return r.json(); },
            function(e) { throw e; }
          ).then(
            function(fdaData) {
              var result = fdaData.results && fdaData.results[0];
              if (!result) {
                var searchQuery2 = 'openfda.generic_name:"' + (genericName || medicineName) + '"';
                var fdaUrl2 = openfdaEndpoints[0] + '?search=' + encodeURIComponent(searchQuery2) + '&limit=1';
                return fetchWithTimeout(fdaUrl2, {}, 12000).then(
                  function(r2) { clearTimeout(0); return r2; },
                  function(e2) { throw e2; }
                ).then(
                  function(r2) { return r2.json(); },
                  function(e2) { throw e2; }
                ).then(function(fdaData2) { return fdaData2.results && fdaData2.results[0] ? fdaData2.results[0] : null; });
              }
              return result;
            },
            function(e) { throw e; }
          ).then(
            function(fdaResult) {
              state.setProcessing(false);
              navigation.replace('ResultScreen', {
                medicineName: medicineName,
                genericName: genericName,
                ocrConfidence: confidence,
                fdaResult: fdaResult,
                photoUri: cameraPhoto ? cameraPhoto.uri : null,
                fromScan: true
              });
            },
            function(err) {
              state.setProcessing(false);
              navigation.replace('ResultScreen', {
                medicineName: medicineName,
                genericName: genericName,
                ocrConfidence: confidence,
                fdaResult: null,
                photoUri: cameraPhoto ? cameraPhoto.uri : null,
                fromScan: true
              });
            }
          );
        },
        function(err) {
          state.setProcessing(false);
          var errMsg = err && err.message;
          if (errMsg === 'image-convert-failed') {
            state.setScanError('Could not process image. Please try again or use Manual Search.');
          } else {
            state.setScanError('OCR failed. Try again or use Manual Search.');
          }
        }
      );
    }, [cameraPhoto]);

    useEffect(function() {
      if (cameraPhoto && cameraPhoto.uri && !state.processing) {
        runOcrAndLookup(cameraPhoto.uri);
      }
    }, [cameraPhoto ? cameraPhoto.uri : null]);

    var handleTakePhoto = function() {
      state.setScanError(null);
      takePhoto().then(function(result) {
        if (result && result.error) {
          state.setScanError('Camera error: ' + result.error);
        }
      });
    };

    var handlePickImage = function() {
      state.setScanError(null);
      pickImage({ allowsEditing: true }).then(function(result) {
        if (result && result.error) {
          state.setScanError('Gallery error: ' + result.error);
        }
      });
    };

    var screenHeight = Dimensions.get('window').height;
    var scrollH = screenHeight - insets.top - insets.bottom;

    return React.createElement(View, { style: { flex: 1, backgroundColor: '#0F172A' } },
      React.createElement(StatusBar, { backgroundColor: '#0F172A', barStyle: 'light-content' }),
      React.createElement(View, {
        style: { flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + 12, paddingBottom: 12, paddingHorizontal: 16, backgroundColor: '#0F172A' },
        componentId: 'scan-header'
      },
        React.createElement(TouchableOpacity, { onPress: function() { navigation.goBack(); }, style: { padding: 8, marginRight: 8 }, componentId: 'scan-back-btn' },
          React.createElement(Ionicons, { name: 'arrow-back', size: 24, color: '#FFFFFF' })
        ),
        React.createElement(Text, { style: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', flex: 1 } }, 'Scan Medicine'),
        React.createElement(TouchableOpacity, { onPress: function() { navigation.replace('ManualSearchScreen', {}); }, style: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: primaryColor + '40', borderRadius: 8 }, componentId: 'scan-manual-btn' },
          React.createElement(Text, { style: { fontSize: 13, color: '#FFFFFF', fontWeight: '600' } }, 'Manual')
        )
      ),
      React.createElement(View, { style: { flex: 1, backgroundColor: '#1E293B' } },
        cameraPhoto && cameraPhoto.uri
          ? React.createElement(Image, {
              source: { uri: cameraPhoto.uri },
              style: { width: '100%', height: Platform.OS === 'web' ? 320 : 380, backgroundColor: '#334155' },
              resizeMode: 'cover',
              componentId: 'scan-preview'
            })
          : React.createElement(View, {
              style: { width: '100%', height: Platform.OS === 'web' ? 320 : 380, backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center' },
              componentId: 'scan-placeholder'
            },
              React.createElement(Ionicons, { name: 'camera', size: 72, color: 'rgba(255,255,255,0.2)' }),
              React.createElement(Text, { style: { color: 'rgba(255,255,255,0.5)', fontSize: 16, marginTop: 16, textAlign: 'center', paddingHorizontal: 32 } }, 'Tap the capture button below to\nphotograph a medicine label or box')
            ),
        state.processing
          ? React.createElement(View, { style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center' }, componentId: 'scan-processing-overlay' },
              React.createElement(ActivityIndicator, { size: 'large', color: '#38BDF8' }),
              React.createElement(Text, { style: { color: '#FFFFFF', fontSize: 16, marginTop: 16, fontWeight: '600' } }, state.statusMsg || 'Processing…'),
              React.createElement(Text, { style: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 6 } }, 'This may take a moment')
            )
          : null
      ),
      React.createElement(View, { style: { backgroundColor: '#0F172A', paddingBottom: insets.bottom + 20, paddingTop: 20, paddingHorizontal: 24 } },
        state.scanError
          ? React.createElement(View, { style: { backgroundColor: '#7F1D1D', borderRadius: 10, padding: 12, marginBottom: 14, flexDirection: 'row', alignItems: 'center' }, componentId: 'scan-error' },
              React.createElement(Ionicons, { name: 'warning', size: 18, color: '#FCA5A5' }),
              React.createElement(Text, { style: { color: '#FCA5A5', fontSize: 13, marginLeft: 8, flex: 1 } }, state.scanError)
            )
          : null,
        cameraError
          ? React.createElement(View, { style: { backgroundColor: '#7F1D1D', borderRadius: 10, padding: 12, marginBottom: 14, flexDirection: 'row', alignItems: 'center' } },
              React.createElement(Ionicons, { name: 'warning', size: 18, color: '#FCA5A5' }),
              React.createElement(Text, { style: { color: '#FCA5A5', fontSize: 13, marginLeft: 8, flex: 1 } }, cameraError)
            )
          : null,
        React.createElement(View, { style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' } },
          React.createElement(TouchableOpacity, {
            onPress: handlePickImage,
            style: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
            disabled: state.processing,
            componentId: 'scan-gallery-btn'
          },
            React.createElement(Ionicons, { name: 'images', size: 26, color: state.processing ? 'rgba(255,255,255,0.3)' : '#FFFFFF' })
          ),
          React.createElement(TouchableOpacity, {
            onPress: handleTakePhoto,
            style: { width: 76, height: 76, borderRadius: 38, backgroundColor: state.processing ? '#475569' : primaryColor, alignItems: 'center', justifyContent: 'center', shadowColor: primaryColor, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 12, elevation: 8, borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)' },
            disabled: state.processing,
            componentId: 'scan-capture-btn'
          },
            React.createElement(Ionicons, { name: 'camera', size: 34, color: '#FFFFFF' })
          ),
          React.createElement(TouchableOpacity, {
            onPress: function() { navigation.replace('ManualSearchScreen', { fromScan: true }); },
            style: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
            disabled: state.processing,
            componentId: 'scan-keyboard-btn'
          },
            React.createElement(Ionicons, { name: 'search', size: 26, color: state.processing ? 'rgba(255,255,255,0.3)' : '#FFFFFF' })
          )
        ),
        React.createElement(Text, { style: { color: 'rgba(255,255,255,0.45)', fontSize: 12, textAlign: 'center', marginTop: 14 } }, 'Hold phone steady and ensure the medicine name is clearly visible')
      )
    );
  };
  // @end:ScanScreen

  // @section:ResultScreen-state @depends:[ThemeContext]
  var useResultState = function() {
    var savingState = useState(false);
    var saving = savingState[0];
    var setSaving = savingState[1];
    var savedState = useState(false);
    var saved = savedState[0];
    var setSaved = savedState[1];
    var saveErrState = useState(null);
    var saveErr = saveErrState[0];
    var setSaveErr = saveErrState[1];
    return { saving: saving, setSaving: setSaving, saved: saved, setSaved: setSaved, saveErr: saveErr, setSaveErr: setSaveErr };
  };
  // @end:ResultScreen-state

  // @section:ResultScreen @depends:[ResultScreen-state,DisclaimerBanner,SectionCard,ThemeContext,styles]
var ResultScreen = function(props) {
    var navigation = props.navigation;
    var route = props.route;
    var params = route && route.params ? route.params : {};
    var medicineName = params.medicineName || 'Unknown Medicine';
    var genericName = params.genericName || '';
    var ocrConfidence = params.ocrConfidence || 'medium';
    var fdaResult = params.fdaResult || null;
    var photoUri = params.photoUri || null;

    var themeCtx = useTheme();
    var theme = themeCtx.theme;
    var insets = useSafeAreaInsets();
    var state = useResultState();
    var insertScan = useMutation('medicine_scans', 'insert');
    var mutate = insertScan.mutate;

    var scrollBottomPadding = insets.bottom + SCROLL_EXTRA_PADDING + 80;

    var extractFdaField = useCallback(function(fieldArr) {
      if (!fieldArr || !Array.isArray(fieldArr) || fieldArr.length === 0) return '';
      return fieldArr[0];
    }, []);

    var getConfidenceScore = useCallback(function(confidence) {
      if (confidence === 'high') return 0.9;
      if (confidence === 'medium') return 0.6;
      return 0.3;
    }, []);

    var getConfidenceColor = useCallback(function(confidence) {
      if (confidence === 'high') return successColor;
      if (confidence === 'medium') return warningColor;
      return errorColor;
    }, []);

    var brand = fdaResult && fdaResult.openfda && fdaResult.openfda.brand_name ? fdaResult.openfda.brand_name[0] : medicineName;
    var generic = fdaResult && fdaResult.openfda && fdaResult.openfda.generic_name ? fdaResult.openfda.generic_name[0] : genericName;
    var uses = extractFdaField(fdaResult && fdaResult.indications_and_usage);
    var dosage = extractFdaField(fdaResult && fdaResult.dosage_and_administration);
    var sideEffects = extractFdaField(fdaResult && fdaResult.adverse_reactions);
    var warnings = extractFdaField(fdaResult && fdaResult.warnings) || extractFdaField(fdaResult && fdaResult.warnings_and_cautions);
    var rxStatus = fdaResult && fdaResult.openfda && fdaResult.openfda.product_type ? fdaResult.openfda.product_type[0] : 'Unknown';
    var manufacturer = fdaResult && fdaResult.openfda && fdaResult.openfda.manufacturer_name ? fdaResult.openfda.manufacturer_name[0] : '';

    var handleSave = function() {
      if (state.saved) return;
      state.setSaving(true);
      state.setSaveErr(null);
      var now = new Date().toISOString();
      mutate({
        medicine_name: brand || medicineName,
        ocr_confidence: getConfidenceScore(ocrConfidence),
        generic_name: generic || '',
        common_uses: uses ? uses.substring(0, 500) : '',
        standard_dosage: dosage ? dosage.substring(0, 500) : '',
        side_effects: sideEffects ? sideEffects.substring(0, 500) : '',
        warnings: warnings ? warnings.substring(0, 500) : '',
        prescription_status: rxStatus,
        api_source: fdaResult ? 'OpenFDA' : 'OCR Only',
        scan_date: now,
        thumbnail_base64: ''
      }).then(function() {
        state.setSaving(false);
        state.setSaved(true);
        Platform.OS === 'web' ? window.alert('Saved to My Medicines!') : Alert.alert('Saved!', 'Medicine saved to your history.');
      }, function(err) {
        state.setSaving(false);
        state.setSaveErr('Could not save. Please try again.');
      });
    };

    return React.createElement(View, { style: { flex: 1, backgroundColor: theme.colors.background } },
      React.createElement(StatusBar, { backgroundColor: primaryColor, barStyle: 'light-content' }),
      React.createElement(View, {
        style: { backgroundColor: primaryColor, paddingTop: insets.top + 12, paddingBottom: 20, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
        componentId: 'result-header'
      },
        React.createElement(TouchableOpacity, { onPress: function() { navigation.goBack(); }, style: { padding: 8, marginRight: 8 }, componentId: 'result-back-btn' },
          React.createElement(Ionicons, { name: 'arrow-back', size: 24, color: '#FFFFFF' })
        ),
        React.createElement(View, { style: { flex: 1 } },
          React.createElement(Text, { style: { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 } }, 'Medicine Result'),
          React.createElement(Text, { style: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' }, numberOfLines: 1 }, brand || medicineName)
        )
      ),
      React.createElement(ScrollView, {
        style: { flex: 1 },
        contentContainerStyle: { paddingTop: 20, paddingHorizontal: 16, paddingBottom: scrollBottomPadding }
      },
        React.createElement(View, { style: { backgroundColor: cardColor, borderRadius: 16, padding: 18, marginBottom: 16, shadowColor: primaryColor, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.10, shadowRadius: 10, elevation: 3 }, componentId: 'result-name-card' },
          React.createElement(View, { style: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 } },
            React.createElement(View, { style: { width: 44, height: 44, borderRadius: 12, backgroundColor: primaryColor + '18', alignItems: 'center', justifyContent: 'center', marginRight: 12 } },
              React.createElement(MaterialIcons, { name: 'medication', size: 26, color: primaryColor })
            ),
            React.createElement(View, { style: { flex: 1 } },
              React.createElement(Text, { style: { fontSize: 20, fontWeight: '800', color: textPrimary } }, brand || medicineName),
              generic ? React.createElement(Text, { style: { fontSize: 14, color: textSecondary, marginTop: 2 } }, 'Generic: ' + generic) : null
            )
          ),
          React.createElement(View, { style: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } },
            manufacturer ? React.createElement(View, { style: { backgroundColor: '#F1F5F9', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 } },
              React.createElement(Text, { style: { fontSize: 12, color: textSecondary } }, manufacturer)
            ) : null,
            React.createElement(View, { style: { backgroundColor: rxStatus === 'OTC' || rxStatus === 'HUMAN OTC DRUG' ? '#DCFCE7' : rxStatus === 'Unknown' ? '#F1F5F9' : '#FEE2E2', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 } },
              React.createElement(Text, { style: { fontSize: 12, fontWeight: '700', color: rxStatus === 'OTC' || rxStatus === 'HUMAN OTC DRUG' ? '#166534' : rxStatus === 'Unknown' ? textSecondary : '#991B1B' } }, rxStatus === 'HUMAN OTC DRUG' ? 'OTC' : rxStatus === 'HUMAN PRESCRIPTION DRUG' ? 'Prescription Required' : rxStatus)
            ),
            React.createElement(View, { style: { backgroundColor: getConfidenceColor(ocrConfidence) + '18', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 } },
              React.createElement(MaterialIcons, { name: 'visibility', size: 14, color: getConfidenceColor(ocrConfidence) }),
              React.createElement(Text, { style: { fontSize: 12, fontWeight: '700', color: getConfidenceColor(ocrConfidence) } }, 'OCR: ' + Math.round(getConfidenceScore(ocrConfidence) * 100) + '%')
            )
          )
        ),
        !fdaResult
          ? React.createElement(View, { style: { backgroundColor: '#FFF7ED', borderRadius: 12, padding: 14, marginBottom: 16, borderLeftWidth: 3, borderLeftColor: warningColor, flexDirection: 'row', alignItems: 'flex-start' } },
              React.createElement(MaterialIcons, { name: 'search-off', size: 20, color: '#C2410C', style: { marginRight: 8, marginTop: 1 } }),
              React.createElement(Text, { style: { flex: 1, fontSize: 13, color: '#9A3412', lineHeight: 20 } }, 'No detailed information found in the drug database. The name may be misspelled or not yet in the database. Try Manual Search for better results.')
            )
          : null,
        React.createElement(DisclaimerBanner, { theme: theme }),
        React.createElement(SectionCard, { theme: theme, icon: 'assignment', label: 'Common Uses', content: uses, accentCol: successColor }),
        React.createElement(SectionCard, { theme: theme, icon: 'straighten', label: 'Standard Dosage', content: dosage, accentCol: primaryColor }),
        React.createElement(SectionCard, { theme: theme, icon: 'report-problem', label: 'Side Effects', content: sideEffects, accentCol: warningColor }),
        React.createElement(SectionCard, { theme: theme, icon: 'warning', label: 'Warnings', content: warnings, accentCol: errorColor }),
        state.saveErr
          ? React.createElement(Text, { style: { color: errorColor, fontSize: 13, textAlign: 'center', marginBottom: 8 } }, state.saveErr)
          : null
      ),
      React.createElement(View, {
        style: { position: 'absolute', bottom: insets.bottom + 12, left: 16, right: 16, flexDirection: 'row', gap: 10 },
        componentId: 'result-actions'
      },
        React.createElement(TouchableOpacity, {
          onPress: function() { navigation.navigate('Home'); },
          style: { flex: 1, backgroundColor: cardColor, borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: primaryColor + '40' },
          componentId: 'result-scan-another-btn'
        },
          React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: primaryColor } }, 'Scan Another')
        ),
        React.createElement(TouchableOpacity, {
          onPress: handleSave,
          style: { flex: 1.3, backgroundColor: state.saved ? successColor : primaryColor, borderRadius: 12, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', shadowColor: primaryColor, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
          disabled: state.saving || state.saved,
          componentId: 'result-save-btn'
        },
          state.saving
            ? React.createElement(ActivityIndicator, { size: 'small', color: '#FFFFFF' })
            : React.createElement(Ionicons, { name: state.saved ? 'checkmark-circle' : 'bookmark', size: 18, color: '#FFFFFF' }),
          React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', marginLeft: 6 } }, state.saving ? 'Saving…' : state.saved ? 'Saved!' : 'Save Medicine')
        )
      )
    );
  };
// @end:ResultScreen

  // @section:ManualSearchScreen-state @depends:[ThemeContext]
  var useManualSearchState = function() {
    var themeCtx = useTheme();
    var theme = themeCtx.theme;
    var queryState = useState('');
    var searchQuery = queryState[0];
    var setSearchQuery = queryState[1];
    var loadingState = useState(false);
    var searchLoading = loadingState[0];
    var setSearchLoading = loadingState[1];
    var errorState = useState(null);
    var searchError = errorState[0];
    var setSearchError = errorState[1];
    var resultsState = useState([]);
    var searchResults = resultsState[0];
    var setSearchResults = resultsState[1];
    var hasSearchedState = useState(false);
    var hasSearched = hasSearchedState[0];
    var setHasSearched = hasSearchedState[1];
    return { theme: theme, searchQuery: searchQuery, setSearchQuery: setSearchQuery, searchLoading: searchLoading, setSearchLoading: setSearchLoading, searchError: searchError, setSearchError: setSearchError, searchResults: searchResults, setSearchResults: setSearchResults, hasSearched: hasSearched, setHasSearched: setHasSearched };
  };
  // @end:ManualSearchScreen-state

  // @section:ManualSearchScreen @depends:[ManualSearchScreen-state,fetch-utils,ThemeContext,styles]
  var ManualSearchScreen = function(props) {
    var navigation = props.navigation;
    var route = props.route;
    var params = route && route.params ? route.params : {};
    var ocrSuggestion = params.ocrSuggestion || '';
    var fromScan = params.fromScan || false;
    var insets = useSafeAreaInsets();
    var state = useManualSearchState();

    useEffect(function() {
      if (ocrSuggestion && ocrSuggestion.length > 0) {
        state.setSearchQuery(ocrSuggestion);
      }
    }, [ocrSuggestion]);

    var handleSearch = function() {
      var q = state.searchQuery.trim();
      if (!q) return;
      state.setSearchLoading(true);
      state.setSearchError(null);
      state.setSearchResults([]);
      state.setHasSearched(true);
      var searchUrl1 = openfdaEndpoints[0] + '?search=' + encodeURIComponent('openfda.brand_name:"' + q + '"') + '&limit=5';
      var searchUrl2 = openfdaEndpoints[0] + '?search=' + encodeURIComponent('openfda.generic_name:"' + q + '"') + '&limit=5';
      var searchUrl3 = openfdaEndpoints[0] + '?search=' + encodeURIComponent(q) + '&limit=5';

      fetchWithTimeout(searchUrl1, {}, 12000).then(
        function(r) { clearTimeout(0); return r.ok ? r.json() : Promise.resolve({ results: [] }); },
        function() { return { results: [] }; }
      ).then(function(d1) {
        var res1 = d1.results || [];
        if (res1.length > 0) return res1;
        return fetchWithTimeout(searchUrl2, {}, 12000).then(
          function(r) { clearTimeout(0); return r.ok ? r.json() : Promise.resolve({ results: [] }); },
          function() { return { results: [] }; }
        ).then(function(d2) {
          var res2 = d2.results || [];
          if (res2.length > 0) return res2;
          return fetchWithTimeout(searchUrl3, {}, 12000).then(
            function(r) { clearTimeout(0); return r.ok ? r.json() : Promise.resolve({ results: [] }); },
            function() { return { results: [] }; }
          ).then(function(d3) { return d3.results || []; });
        });
      }).then(
        function(results) {
          state.setSearchLoading(false);
          state.setSearchResults(results);
          if (results.length === 0) {
            state.setSearchError('No medicines found for "' + q + '". Try a different spelling or check the name.');
          }
        },
        function(err) {
          state.setSearchLoading(false);
          state.setSearchError('Search failed. Please check your connection and try again.');
        }
      );
    };

    var handleSelectResult = function(fdaResult) {
      var brand = fdaResult.openfda && fdaResult.openfda.brand_name ? fdaResult.openfda.brand_name[0] : state.searchQuery;
      var generic = fdaResult.openfda && fdaResult.openfda.generic_name ? fdaResult.openfda.generic_name[0] : '';
      navigation.replace('ResultScreen', {
        medicineName: brand,
        genericName: generic,
        ocrConfidence: 'high',
        fdaResult: fdaResult,
        photoUri: null,
        fromScan: false
      });
    };

    var scrollBottomPadding = insets.bottom + SCROLL_EXTRA_PADDING;

    return React.createElement(KeyboardAvoidingView, {
      style: { flex: 1, backgroundColor: state.theme.colors.background },
      behavior: Platform.OS === 'ios' ? 'padding' : (Platform.OS === 'web' ? undefined : 'height')
    },
      React.createElement(StatusBar, { backgroundColor: primaryColor, barStyle: 'light-content' }),
      React.createElement(View, {
        style: { backgroundColor: primaryColor, paddingTop: insets.top + 12, paddingBottom: 20, paddingHorizontal: 16 },
        componentId: 'manual-header'
      },
        React.createElement(View, { style: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 } },
          React.createElement(TouchableOpacity, { onPress: function() { navigation.goBack(); }, style: { padding: 8, marginRight: 8 }, componentId: 'manual-back-btn' },
            React.createElement(Ionicons, { name: 'arrow-back', size: 24, color: '#FFFFFF' })
          ),
          React.createElement(Text, { style: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', flex: 1 } }, 'Manual Medicine Search')
        ),
        fromScan ? React.createElement(View, { style: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 8, padding: 10, marginBottom: 12, flexDirection: 'row', alignItems: 'center' } },
          React.createElement(Ionicons, { name: 'information-circle', size: 18, color: 'rgba(255,255,255,0.9)' }),
          React.createElement(Text, { style: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginLeft: 8, flex: 1 } }, 'OCR confidence was low. Please type the medicine name manually.')
        ) : null,
        React.createElement(View, { style: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 12, overflow: 'hidden', alignItems: 'center' } },
          React.createElement(Ionicons, { name: 'search', size: 20, color: textSecondary, style: { marginLeft: 14 } }),
          React.createElement(TextInput, {
            value: state.searchQuery,
            onChangeText: state.setSearchQuery,
            onSubmitEditing: handleSearch,
            placeholder: 'e.g. Aspirin, Metformin, Paracetamol…',
            placeholderTextColor: textSecondary,
            style: { flex: 1, fontSize: 16, color: textPrimary, paddingVertical: 13, paddingHorizontal: 10 },
            returnKeyType: 'search',
            autoCapitalize: 'words',
            autoCorrect: false,
            componentId: 'manual-search-input'
          }),
          React.createElement(TouchableOpacity, {
            onPress: handleSearch,
            style: { backgroundColor: accentColor, paddingHorizontal: 18, paddingVertical: 13, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
            disabled: state.searchLoading,
            componentId: 'manual-search-submit'
          },
            state.searchLoading
              ? React.createElement(ActivityIndicator, { size: 'small', color: '#FFFFFF' })
              : React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' } }, 'Search')
          )
        )
      ),
      React.createElement(ScrollView, {
        style: { flex: 1 },
        contentContainerStyle: { paddingTop: 18, paddingHorizontal: 16, paddingBottom: scrollBottomPadding },
        keyboardShouldPersistTaps: 'handled'
      },
        state.searchError
          ? React.createElement(View, { style: { backgroundColor: '#FFF1F2', borderRadius: 12, padding: 16, borderLeftWidth: 3, borderLeftColor: errorColor, marginBottom: 16 }, componentId: 'manual-error' },
              React.createElement(Text, { style: { color: '#9F1239', fontSize: 14 } }, state.searchError)
            )
          : null,
        !state.hasSearched && !state.searchLoading
          ? React.createElement(View, { style: { alignItems: 'center', paddingTop: 48 }, componentId: 'manual-empty-state' },
              React.createElement(View, { style: { width: 80, height: 80, borderRadius: 40, backgroundColor: primaryColor + '15', alignItems: 'center', justifyContent: 'center', marginBottom: 18 } },
                React.createElement(Ionicons, { name: 'search', size: 40, color: primaryColor })
              ),
              React.createElement(Text, { style: { fontSize: 18, fontWeight: '700', color: textPrimary, marginBottom: 10 } }, 'Search for a Medicine'),
              React.createElement(Text, { style: { fontSize: 14, color: textSecondary, textAlign: 'center', lineHeight: 22, paddingHorizontal: 16 } }, 'Type the brand name or generic name of any medicine to look up its full prescription details.')
            )
          : null,
        state.searchResults.map(function(result, index) {
          var rBrand = result.openfda && result.openfda.brand_name ? result.openfda.brand_name[0] : 'Unknown';
          var rGeneric = result.openfda && result.openfda.generic_name ? result.openfda.generic_name[0] : '';
          var rMfr = result.openfda && result.openfda.manufacturer_name ? result.openfda.manufacturer_name[0] : '';
          var rType = result.openfda && result.openfda.product_type ? result.openfda.product_type[0] : '';
          return React.createElement(TouchableOpacity, {
            key: String(index),
            onPress: function() { handleSelectResult(result); },
            style: { backgroundColor: cardColor, borderRadius: 14, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
            componentId: 'manual-result-' + index
          },
            React.createElement(View, { style: { width: 46, height: 46, borderRadius: 12, backgroundColor: primaryColor + '18', alignItems: 'center', justifyContent: 'center', marginRight: 14 } },
              React.createElement(MaterialIcons, { name: 'medication', size: 26, color: primaryColor })
            ),
            React.createElement(View, { style: { flex: 1 } },
              React.createElement(Text, { style: { fontSize: 16, fontWeight: '700', color: textPrimary, marginBottom: 2 } }, rBrand),
              rGeneric ? React.createElement(Text, { style: { fontSize: 13, color: textSecondary, marginBottom: 2 } }, rGeneric) : null,
              React.createElement(View, { style: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 } },
                rMfr ? React.createElement(Text, { style: { fontSize: 11, color: textSecondary } }, rMfr) : null,
                rType ? React.createElement(View, { style: { backgroundColor: rType.includes('OTC') ? '#DCFCE7' : '#FEE2E2', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 } },
                  React.createElement(Text, { style: { fontSize: 11, fontWeight: '600', color: rType.includes('OTC') ? '#166534' : '#991B1B' } }, rType.includes('OTC') ? 'OTC' : 'Rx')
                ) : null
              )
            ),
            React.createElement(Ionicons, { name: 'chevron-forward', size: 20, color: textSecondary })
          );
        })
      )
    );
  };
  // @end:ManualSearchScreen

  // @section:HistoryScreen-state @depends:[ThemeContext]
  var useHistoryState = function() {
    var themeCtx = useTheme();
    var theme = themeCtx.theme;
    var filterState = useState('');
    var filterText = filterState[0];
    var setFilterText = filterState[1];
    return { theme: theme, filterText: filterText, setFilterText: setFilterText };
  };
  // @end:HistoryScreen-state

  // @section:HistoryScreen @depends:[HistoryScreen-state,ThemeContext,styles]
  var HistoryScreen = function(props) {
    var navigation = props.navigation;
    var state = useHistoryState();
    var insets = useSafeAreaInsets();
    var scansQuery = useQuery('medicine_scans', {}, { column: 'scan_date', ascending: false });
    var scans = scansQuery.data;
    var scansLoading = scansQuery.loading;
    var scansError = scansQuery.error;
    var refetch = scansQuery.refetch;
    var deleteScan = useMutation('medicine_scans', 'delete');
    var doDelete = deleteScan.mutate;

    var scrollBottomPadding = Platform.OS === 'web' ? WEB_TAB_MENU_PADDING : (TAB_MENU_HEIGHT + insets.bottom + SCROLL_EXTRA_PADDING);

    var filteredScans = useMemo(function() {
      var all = scans || [];
      if (!state.filterText.trim()) return all;
      var lower = state.filterText.toLowerCase();
      return all.filter(function(s) {
        return (s.medicine_name || '').toLowerCase().includes(lower) || (s.generic_name || '').toLowerCase().includes(lower);
      });
    }, [scans, state.filterText]);

    var handleDelete = function(id) {
      var doIt = function() {
        doDelete({ id: id }).then(function() { refetch(); }, function(err) {
          Platform.OS === 'web' ? window.alert('Could not delete.') : Alert.alert('Error', 'Could not delete.');
        });
      };
      if (Platform.OS === 'web') {
        if (window.confirm('Remove this medicine from history?')) doIt();
      } else {
        Alert.alert('Remove Medicine', 'Remove this medicine from your history?', [{ text: 'Cancel' }, { text: 'Remove', style: 'destructive', onPress: doIt }]);
      }
    };

    var handleViewDetail = function(scan) {
      navigation.push('ResultScreen', {
        medicineName: scan.medicine_name || '',
        genericName: scan.generic_name || '',
        ocrConfidence: 'high',
        fdaResult: null,
        photoUri: null,
        fromHistory: true,
        savedData: {
          uses: scan.common_uses,
          dosage: scan.standard_dosage,
          sideEffects: scan.side_effects,
          warnings: scan.warnings,
          rxStatus: scan.prescription_status,
          apiSource: scan.api_source
        }
      });
    };

    var formatDate = function(dateStr) {
      if (!dateStr) return '';
      try {
        var d = new Date(dateStr);
        return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } catch (e) { return dateStr; }
    };

    return React.createElement(View, { style: { flex: 1, backgroundColor: state.theme.colors.background } },
      React.createElement(StatusBar, { backgroundColor: primaryColor, barStyle: 'light-content' }),
      React.createElement(View, {
        style: { backgroundColor: primaryColor, paddingTop: insets.top + 16, paddingBottom: 20, paddingHorizontal: 16 },
        componentId: 'history-header'
      },
        React.createElement(Text, { style: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginBottom: 14 }, componentId: 'history-title' }, 'My Medicines'),
        React.createElement(View, { style: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 10, alignItems: 'center', paddingHorizontal: 12 } },
          React.createElement(Ionicons, { name: 'search', size: 18, color: 'rgba(255,255,255,0.8)' }),
          React.createElement(TextInput, {
            value: state.filterText,
            onChangeText: state.setFilterText,
            placeholder: 'Search medicines…',
            placeholderTextColor: 'rgba(255,255,255,0.6)',
            style: { flex: 1, fontSize: 15, color: '#FFFFFF', paddingVertical: 10, paddingHorizontal: 8 },
            autoCapitalize: 'none',
            autoCorrect: false,
            componentId: 'history-filter-input'
          }),
          state.filterText.length > 0
            ? React.createElement(TouchableOpacity, { onPress: function() { state.setFilterText(''); }, componentId: 'history-clear-filter' },
                React.createElement(Ionicons, { name: 'close-circle', size: 18, color: 'rgba(255,255,255,0.8)' })
              )
            : null
        )
      ),
      scansLoading
        ? React.createElement(View, { style: { flex: 1, alignItems: 'center', justifyContent: 'center' }, componentId: 'history-loading' },
            React.createElement(ActivityIndicator, { size: 'large', color: primaryColor }),
            React.createElement(Text, { style: { color: textSecondary, marginTop: 12, fontSize: 14 } }, 'Loading history…')
          )
        : filteredScans.length === 0
        ? React.createElement(View, { style: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }, componentId: 'history-empty' },
            React.createElement(View, { style: { width: 80, height: 80, borderRadius: 40, backgroundColor: primaryColor + '15', alignItems: 'center', justifyContent: 'center', marginBottom: 20 } },
              React.createElement(Ionicons, { name: 'time', size: 40, color: primaryColor })
            ),
            React.createElement(Text, { style: { fontSize: 20, fontWeight: '700', color: textPrimary, marginBottom: 10 } }, state.filterText ? 'No Results' : 'No History Yet'),
            React.createElement(Text, { style: { fontSize: 14, color: textSecondary, textAlign: 'center', lineHeight: 22 } }, state.filterText ? 'No medicines matched your search.' : 'Scan your first medicine to build your personal medicine history.'),
            !state.filterText
              ? React.createElement(TouchableOpacity, {
                  onPress: function() { navigation.navigate('Home'); },
                  style: { marginTop: 24, backgroundColor: primaryColor, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 28 },
                  componentId: 'history-scan-first-btn'
                },
                  React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' } }, 'Scan a Medicine')
                )
              : null
          )
        : React.createElement(FlatList, {
            data: filteredScans,
            keyExtractor: function(item) { return item.id; },
            contentContainerStyle: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: scrollBottomPadding },
            renderItem: function(itemData) {
              var scan = itemData.item;
              var statusColor = scan.prescription_status === 'OTC' || scan.prescription_status === 'HUMAN OTC DRUG' ? successColor : scan.prescription_status === 'Unknown' ? textSecondary : errorColor;
              return React.createElement(TouchableOpacity, {
                onPress: function() { handleViewDetail(scan); },
                style: { backgroundColor: cardColor, borderRadius: 14, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
                componentId: 'history-item-' + scan.id
              },
                React.createElement(View, { style: { width: 48, height: 48, borderRadius: 14, backgroundColor: primaryColor + '15', alignItems: 'center', justifyContent: 'center', marginRight: 14 } },
                  React.createElement(MaterialIcons, { name: 'medication', size: 28, color: primaryColor })
                ),
                React.createElement(View, { style: { flex: 1 } },
                  React.createElement(Text, { style: { fontSize: 16, fontWeight: '700', color: textPrimary, marginBottom: 2 } }, scan.medicine_name),
                  scan.generic_name ? React.createElement(Text, { style: { fontSize: 13, color: textSecondary, marginBottom: 4 } }, scan.generic_name) : null,
                  React.createElement(View, { style: { flexDirection: 'row', alignItems: 'center', gap: 8 } },
                    React.createElement(Ionicons, { name: 'time-outline', size: 13, color: textSecondary }),
                    React.createElement(Text, { style: { fontSize: 12, color: textSecondary } }, formatDate(scan.scan_date)),
                    scan.api_source ? React.createElement(View, { style: { backgroundColor: '#F1F5F9', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 } },
                      React.createElement(Text, { style: { fontSize: 11, color: textSecondary } }, scan.api_source)
                    ) : null
                  )
                ),
                React.createElement(View, { style: { alignItems: 'flex-end', gap: 8 } },
                  React.createElement(TouchableOpacity, {
                    onPress: function() { handleDelete(scan.id); },
                    style: { padding: 6 },
                    componentId: 'history-delete-' + scan.id
                  },
                    React.createElement(Ionicons, { name: 'trash-outline', size: 18, color: '#CBD5E1' })
                  ),
                  React.createElement(Ionicons, { name: 'chevron-forward', size: 18, color: '#CBD5E1' })
                )
              );
            }
          })
    );
  };
  // @end:HistoryScreen

  // @section:SettingsScreen @depends:[DisclaimerBanner,ThemeContext,styles]
  var SettingsScreen = function(props) {
    var themeCtx = useTheme();
    var theme = themeCtx.theme;
    var insets = useSafeAreaInsets();
    var scrollBottomPadding = Platform.OS === 'web' ? WEB_TAB_MENU_PADDING : (TAB_MENU_HEIGHT + insets.bottom + SCROLL_EXTRA_PADDING);

    var infoRows = [
      { icon: 'info', label: 'App Version', value: '1.0.0' },
      { icon: 'database', label: 'Drug Database', value: 'OpenFDA (US FDA)' },
      { icon: 'psychology', label: 'OCR Engine', value: 'GPT-4o Vision' },
      { icon: 'public', label: 'Data Source', value: 'api.fda.gov (Free Public API)' },
    ];

    return React.createElement(View, { style: { flex: 1, backgroundColor: theme.colors.background } },
      React.createElement(StatusBar, { backgroundColor: primaryColor, barStyle: 'light-content' }),
      React.createElement(View, {
        style: { backgroundColor: primaryColor, paddingTop: insets.top + 16, paddingBottom: 20, paddingHorizontal: 16 },
        componentId: 'settings-header'
      },
        React.createElement(Text, { style: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' }, componentId: 'settings-title' }, 'About & Info')
      ),
      React.createElement(ScrollView, {
        style: { flex: 1 },
        contentContainerStyle: { paddingTop: 20, paddingHorizontal: 16, paddingBottom: scrollBottomPadding }
      },
        React.createElement(View, { style: { alignItems: 'center', paddingVertical: 24, backgroundColor: cardColor, borderRadius: 18, marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }, componentId: 'settings-logo-card' },
          React.createElement(View, { style: { width: 76, height: 76, borderRadius: 22, backgroundColor: primaryColor, alignItems: 'center', justifyContent: 'center', marginBottom: 14 } },
            React.createElement(MaterialIcons, { name: 'medication', size: 42, color: '#FFFFFF' })
          ),
          React.createElement(Text, { style: { fontSize: 24, fontWeight: '800', color: textPrimary } }, 'MediScan'),
          React.createElement(Text, { style: { fontSize: 14, color: textSecondary, marginTop: 4 } }, 'Your pocket pharmacist reference')
        ),
        React.createElement(View, { style: { backgroundColor: cardColor, borderRadius: 16, marginBottom: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }, componentId: 'settings-info-card' },
          infoRows.map(function(row, index) {
            return React.createElement(View, {
              key: row.label,
              style: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 16, borderBottomWidth: index < infoRows.length - 1 ? 1 : 0, borderBottomColor: '#F1F5F9' }
            },
              React.createElement(View, { style: { width: 36, height: 36, borderRadius: 10, backgroundColor: primaryColor + '15', alignItems: 'center', justifyContent: 'center', marginRight: 14 } },
                React.createElement(MaterialIcons, { name: row.icon, size: 20, color: primaryColor })
              ),
              React.createElement(Text, { style: { flex: 1, fontSize: 14, color: textPrimary, fontWeight: '500' } }, row.label),
              React.createElement(Text, { style: { fontSize: 13, color: textSecondary } }, row.value)
            );
          })
        ),
        React.createElement(Text, { style: { fontSize: 16, fontWeight: '700', color: textPrimary, marginBottom: 12 }, componentId: 'settings-disclaimer-title' }, 'Medical Disclaimer'),
        React.createElement(View, { style: { backgroundColor: '#FEF3C7', borderRadius: 14, padding: 18, marginBottom: 20, borderLeftWidth: 4, borderLeftColor: warningColor, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 } },
          React.createElement(View, { style: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 } },
            React.createElement(MaterialIcons, { name: 'warning', size: 22, color: warningColor }),
            React.createElement(Text, { style: { fontSize: 16, fontWeight: '700', color: '#92400E', marginLeft: 8 } }, 'Important Notice')
          ),
          React.createElement(Text, { style: { fontSize: 14, color: '#92400E', lineHeight: 24 } }, 'This app provides general medicine information for reference only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a licensed doctor or pharmacist before taking, stopping, or changing any medication.')
        ),
        React.createElement(View, { style: { backgroundColor: cardColor, borderRadius: 16, padding: 18, marginBottom: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 }, componentId: 'settings-usage-card' },
          React.createElement(Text, { style: { fontSize: 15, fontWeight: '700', color: textPrimary, marginBottom: 12 } }, 'How the App Works'),
          React.createElement(Text, { style: { fontSize: 14, color: textSecondary, lineHeight: 23 } }, '1. Your camera photo is analyzed by AI (GPT-4o Vision) to extract the medicine name from labels.\n\n2. The extracted name is searched in OpenFDA — the US FDA\'s free public drug database.\n\n3. Results include uses, dosage, side effects, and warnings from official FDA drug label data.\n\n4. All data is for reference only. Always confirm with a medical professional.')
        ),
        React.createElement(View, { style: { backgroundColor: '#F0FDF4', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 8 } },
          React.createElement(MaterialIcons, { name: 'verified', size: 20, color: successColor, style: { marginRight: 10 } }),
          React.createElement(Text, { style: { flex: 1, fontSize: 13, color: '#166534', lineHeight: 20 } }, 'Data powered by OpenFDA — the official US Food & Drug Administration open data platform.')
        )
      )
    );
  };
  // @end:SettingsScreen

  // @section:TabNavigator @depends:[HomeScreen,HistoryScreen,SettingsScreen,navigation-setup]
  var TabNavigator = function() {
    var insets = useSafeAreaInsets();
    var themeCtx = useTheme();
    var theme = themeCtx.theme;
    return React.createElement(View, { style: { flex: 1, width: '100%', height: '100%', overflow: 'hidden' } },
      React.createElement(Tab.Navigator, {
        screenOptions: {
          headerShown: false,
          tabBarStyle: { position: 'absolute', bottom: 0, height: Platform.OS === 'web' ? TAB_MENU_HEIGHT : TAB_MENU_HEIGHT + insets.bottom, paddingBottom: 0, borderTopWidth: 0, backgroundColor: cardColor, shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 12 },
          tabBarItemStyle: { padding: 0 },
          tabBarActiveTintColor: primaryColor,
          tabBarInactiveTintColor: textSecondary,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: Platform.OS === 'ios' ? 0 : 4 }
        }
      },
        React.createElement(Tab.Screen, {
          name: 'Home',
          component: HomeScreen,
          options: {
            tabBarLabel: 'Home',
            tabBarIcon: function(p) { return React.createElement(Ionicons, { name: p.focused ? 'home' : 'home-outline', size: 24, color: p.color }); }
          }
        }),
        React.createElement(Tab.Screen, {
          name: 'History',
          component: HistoryScreen,
          options: {
            tabBarLabel: 'My Medicines',
            tabBarIcon: function(p) { return React.createElement(Ionicons, { name: p.focused ? 'time' : 'time-outline', size: 24, color: p.color }); }
          }
        }),
        React.createElement(Tab.Screen, {
          name: 'Settings',
          component: SettingsScreen,
          options: {
            tabBarLabel: 'About',
            tabBarIcon: function(p) { return React.createElement(Ionicons, { name: p.focused ? 'information-circle' : 'information-circle-outline', size: 24, color: p.color }); }
          }
        })
      )
    );
  };
  // @end:TabNavigator

  // @section:MainNavigator @depends:[TabNavigator,ScanScreen,ResultScreen,ManualSearchScreen,navigation-setup]
  var MainNavigator = function() {
    return React.createElement(Stack.Navigator, {
      screenOptions: { headerShown: false },
      initialRouteName: 'Main'
    },
      React.createElement(Stack.Screen, { name: 'Main', component: TabNavigator }),
      React.createElement(Stack.Screen, { name: 'ScanScreen', component: ScanScreen }),
      React.createElement(Stack.Screen, { name: 'ResultScreen', component: ResultScreen, initialParams: { medicineName: null } }),
      React.createElement(Stack.Screen, { name: 'ManualSearchScreen', component: ManualSearchScreen, initialParams: { ocrSuggestion: '', fromScan: false } })
    );
  };
  // @end:MainNavigator

  // @section:styles @depends:[theme]
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: backgroundColor },
    fab: { position: 'absolute', right: 16, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 8 },
    tagBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    tagBadgeText: { fontSize: 11, fontWeight: '700' },
    card: { backgroundColor: cardColor, borderRadius: 14, padding: 16, marginBottom: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  });
  // @end:styles

  // @section:return @depends:[ThemeProvider,MainNavigator]
  return React.createElement(ThemeProvider, null,
    React.createElement(View, { style: { flex: 1, width: '100%', height: '100%' } },
      React.createElement(MainNavigator)
    )
  );
  // @end:return
};
return ComponentFunction;