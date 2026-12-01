import HostCharacter from './HostCharacter';

// Wrapper de compatibilidad para asegurar que ambos nombres funcionen indistintamente
export default function CharacterHost(props) {
  // Mapear props legacy si existen
  const mood = props.mood || props.state || 'idle';
  return (
    <HostCharacter
      {...props}
      state={mood}
    />
  );
}
