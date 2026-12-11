import { Button, Menu, MenuItem, MenuList, MenuPopover, MenuTrigger } from '@fluentui/react-components';
import { WeatherMoonRegular, WeatherSunnyRegular } from '@fluentui/react-icons';

const modes = ['system', 'light', 'dark'];

export function ThemeModeControl({ mode, onChange }) {
  const Icon = mode === 'dark' ? WeatherMoonRegular : WeatherSunnyRegular;
  return <Menu>
    <MenuTrigger disableButtonEnhancement>
      <Button appearance="subtle" icon={<Icon />} aria-label={`Theme mode: ${mode}`} title={`Theme mode: ${mode}`} />
    </MenuTrigger>
    <MenuPopover>
      <MenuList aria-label="Theme mode">
        {modes.map((value) => <MenuItem key={value} onClick={() => onChange(value)}>{value[0].toUpperCase() + value.slice(1)}{mode === value ? ' · Active' : ''}</MenuItem>)}
      </MenuList>
    </MenuPopover>
  </Menu>;
}