import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../firebase/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-:.\' '.split('');
const MAX_ATTEMPTS = 5;

export default function JuegoDigimon() {

  const [digimonName, setDigimonName] = useState('');
  const [digimonImage, setDigimonImage] = useState('');
  const [digimonIndex, setDigimonIndex] = useState('');

  const [guessedLetters, setGuessedLetters] = useState([]);
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [loading, setLoading] = useState(true);

  const [userWin, setUserWin] = useState(0);
  const [userLose, setUserLose] = useState(0);
  const [uid, setUid] = useState(null);

  // Detectar usuario logueado
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) setUid(user.uid);
    });
    return unsub;
  }, []);

  // Cargar stats del usuario
  useEffect(() => {
    if (!uid) return;
    
    const traerDatos = async () => {
      const ref = doc(db, 'usuarios', uid);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        const data = snap.data();
        setUserWin(data.ganados || 0);
        setUserLose(data.perdidos || 0);
      } else {
        await setDoc(ref, { ganados: 0, perdidos: 0 });
      }

      setLoading(false);
    };

    traerDatos();
  }, [uid]);

  // Guardar win/lose
  const guardarResultado = async (acierto) => {
    if (!uid) return;

    const fecha = new Date().toISOString();
    const resultado = {
      uid,
      digimon: digimonName,
      aciertos: acierto ? 1 : 0,
      errores: acierto ? 0 : 1,
      fecha,
    };

    try {
      await setDoc(doc(db, 'resultados', `${uid}_${fecha}`), resultado);
      await updateDoc(doc(db, 'usuarios', uid), {
        ganados: acierto ? userWin + 1 : userWin,
        perdidos: !acierto ? userLose + 1 : userLose
      });
    } catch (e) {
      console.log("Error guardando resultado", e);
    }
  };

  // ⭐⭐⭐ CAMBIO: Obtener Digimon Aleatorio
  const getRandomDigimon = async () => {
    try {
      const response = await fetch("https://digimon-api.vercel.app/api/digimon");
      const data = await response.json();

      const index = Math.floor(Math.random() * data.length);
      const digimon = data[index];

      setDigimonName(digimon.name.toUpperCase());
      setDigimonImage(digimon.img);
      setDigimonIndex(index + 1);
      setLoading(false);

    } catch (err) {
      console.error("Error al obtener Digimon:", err);
    }
  };

  useEffect(() => {
    getRandomDigimon();
  }, []);

  const handleLetterClick = async (letter) => {
    if (guessedLetters.includes(letter) || gameOver || gameWon) return;

    const updated = [...guessedLetters, letter];
    setGuessedLetters(updated);

    if (!digimonName.includes(letter)) {
      const wrong = wrongGuesses + 1;
      setWrongGuesses(wrong);

      if (wrong >= MAX_ATTEMPTS) {
        setGameOver(true);
        setUserLose(userLose + 1);
        await guardarResultado(false);
      }
    } else {
      const allCorrect = digimonName.split('').every((l) => updated.includes(l));
      if (allCorrect) {
        setGameWon(true);
        setUserWin(userWin + 1);
        await guardarResultado(true);
      }
    }
  };

  const renderWord = () =>
    digimonName.split('').map((letter, i) => (
      <Text key={i} style={styles.letter}>
        {guessedLetters.includes(letter) || gameOver || gameWon ? letter : "_"}
      </Text>
    ));

  // ⭐⭐⭐ CAMBIO: Reiniciar usando Digimon
  const restartGame = async () => {
    setGuessedLetters([]);
    setWrongGuesses(0);
    setGameOver(false);
    setGameWon(false);
    setLoading(true);

    await getRandomDigimon();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Adivina el Digimon</Text>
      <Text style={styles.stats}>Ganados: {userWin} | Perdidos: {userLose}</Text>

      {loading ? (
        <ActivityIndicator size="large" />
      ) : (
        <>
          <Text>ID: {digimonIndex}</Text>
          <Image source={{ uri: digimonImage }} style={styles.image} />

          <View style={styles.wordContainer}>{renderWord()}</View>

          <View style={styles.keyboard}>
            {ALPHABET.map((letter) => (
              <TouchableOpacity
                key={letter}
                onPress={() => handleLetterClick(letter)}
                disabled={guessedLetters.includes(letter) || gameOver || gameWon}
                style={[
                  styles.key,
                  guessedLetters.includes(letter) && styles.keyDisabled,
                ]}
              >
                <Text>{letter}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.attempts}>
            Fallos: {wrongGuesses} / {MAX_ATTEMPTS}
          </Text>

          {gameOver && <Text style={styles.lost}>💀 ¡Perdiste! Era: {digimonName}</Text>}
          {gameWon && <Text style={styles.won}>🎉 ¡Ganaste!</Text>}

          {(gameOver || gameWon) && (
            <TouchableOpacity style={styles.button} onPress={restartGame}>
              <Text style={styles.buttonText}>Jugar otra vez</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, alignItems: 'center' },
  title: { fontSize: 24, marginBottom: 10 },
  image: { width: 150, height: 150, marginVertical: 10 },
  stats: { marginBottom: 10, fontSize: 16 },
  wordContainer: { flexDirection: 'row', marginBottom: 20, flexWrap: 'wrap' },
  letter: { fontSize: 28, marginHorizontal: 4 },
  keyboard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
  },
  key: {
    backgroundColor: '#eee',
    padding: 10,
    margin: 4,
    borderRadius: 4,
    width: 40,
    alignItems: 'center',
  },
  keyDisabled: { backgroundColor: '#ccc' },
  attempts: { fontSize: 16, marginBottom: 10 },
  lost: { color: 'red', fontSize: 18 },
  won: { color: 'green', fontSize: 18 },
  button: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#0066cc',
    borderRadius: 5,
  },
  buttonText: { color: 'white', fontWeight: 'bold' },
});
