import { Linking } from 'react-native';
import { Globe, Mail, MapPin, Phone } from 'lucide-react-native';
import { ListGroup, ListItem, toast } from '../ui';

const URLS = {
  email: 'mailto:info@savannafx.co',
  phone: 'tel:+255716885996',
  website: 'https://www.savannafx.co',
};

const open = (type: keyof typeof URLS) => {
  Linking.openURL(URLS[type]).catch(() => toast('This link could not be opened on your device.', 'error'));
};

/** SavannaFX contact details. */
export default function ContactList() {
  return (
    <ListGroup>
      <ListItem icon={Mail} title="Email" subtitle="info@savannafx.co" onPress={() => open('email')} />
      <ListItem icon={Phone} title="Phone" subtitle="+255 716 885 996" onPress={() => open('phone')} />
      <ListItem icon={MapPin} title="Location" subtitle="Dar es Salaam, Tanzania" />
      <ListItem icon={Globe} title="Website" subtitle="www.savannafx.co" onPress={() => open('website')} />
    </ListGroup>
  );
}
