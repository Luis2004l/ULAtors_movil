import { ApiError } from '@/api/client';
import { ErrorBanner, errorMessage } from '@/components/ErrorBanner';
import { useAuth } from '@/context/AuthContext';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { width, height } = useWindowDimensions();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMobile = width < 600;
  const logoSize = isMobile ? 128 : 190;
  const logoMargin = height < 700 ? 4 : 0;

  const canSubmit =
    username.trim() !== '' && password !== '' && !submitting;

  const onSubmit = async () => {
    setSubmitting(true);
    setError(null);

    try {
      await signIn(username.trim(), password);
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError &&
          (caughtError.status === 400 || caughtError.status === 401)
          ? 'Usuario o contraseña inválidos.'
          : errorMessage(caughtError),
      );
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={styles.container}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isMobile && styles.scrollContentMobile,
          ]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          bounces={false}
        >
          <View
            style={[
              styles.content,
              isMobile && styles.contentMobile,
            ]}
          >
            <Image
              source={require('../../assets/images/ulatorts-logo.png')}
              contentFit="contain"
              accessibilityLabel="Logo de ULATORTS"
              style={[
                styles.logo,
                {
                  width: logoSize,
                  height: logoSize,
                  marginBottom: logoMargin,
                },
              ]}
            />
            <Text
              style={[
                styles.title,
                isMobile && styles.titleMobile,
              ]}
            >
              Acceso de técnico
            </Text>

            <ErrorBanner message={error} />

            <View style={[styles.field, isMobile && styles.fieldMobile]}>
              <Text
                style={[
                  styles.label,
                  isMobile && styles.labelMobile,
                ]}
              >
                USUARIO
              </Text>
              <TextInput
                style={[
                  styles.input,
                  isMobile && styles.inputMobile,
                ]}
                placeholder="Usuario"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="username"
                value={username}
                onChangeText={setUsername}
              />
            </View>

            <View style={[styles.field, isMobile && styles.fieldMobile]}>
              <Text
                style={[
                  styles.label,
                  isMobile && styles.labelMobile,
                ]}
              >
                CONTRASEÑA
              </Text>
              <TextInput
                style={[
                  styles.input,
                  isMobile && styles.inputMobile,
                ]}
                placeholder="Contraseña"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                textContentType="password"
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={canSubmit ? onSubmit : undefined}
              />
            </View>

            <Pressable
              style={[
                styles.button,
                isMobile && styles.buttonMobile,
                !canSubmit && styles.buttonDisabled,
              ]}
              onPress={onSubmit}
              disabled={!canSubmit}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Ingresar</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FA',
    
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#F4F7FA',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  scrollContentMobile: {
    paddingTop: 4,
    paddingBottom: 8,
  },
  content: {
    flex: 80,
    marginTop:130,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 28,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    shadowColor: '#202B36',
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  contentMobile: {
    maxWidth: '100%',
    marginTop: 30,
    paddingHorizontal: 22,
  },
  logo: {
    alignSelf: 'center',
    margin: 20,
  },
  title: {
    fontSize: 30,
    lineHeight: 38,
    textAlign: 'center',
    fontWeight: '800',
    color: '#34383D',
  },
  titleMobile: {
    fontSize: 26,
    lineHeight: 32,
  },
  field: {
    marginBottom: 16,
  },
  fieldMobile: {
    marginBottom: 13,
  },
  label: {
    color: '#69727C',
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
    marginBottom: 5,
  },
  labelMobile: {
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    height: 59,
    width: '100%',
    borderWidth: 1,
    borderColor: '#E1E6EC',
    borderRadius: 14,
    paddingHorizontal: 16,
    color: '#171B20',
    backgroundColor: '#F0F3F7',
    fontSize: 17,
  },
  inputMobile: {
    height: 55,
    borderRadius: 14,
  },
  button: {
    height: 66,
    backgroundColor: '#1672CE',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonMobile: {
    height: 62,
    borderRadius: 16,
    marginTop: 21,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 18,
  },
});
