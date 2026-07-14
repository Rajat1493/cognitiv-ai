import { useTranslations } from 'next-intl';
import { Grid, Column, Tile, Button } from '@carbon/react';

export default function NotFoundPage() {
  const t = useTranslations('notFound');

  return (
    <Grid>
      <Column lg={16} md={8} sm={4}>
        <Tile>
          <h1>{t('title')}</h1>
          <p>{t('description')}</p>
          <Button href="/" kind="primary">
            {t('backHome')}
          </Button>
        </Tile>
      </Column>
    </Grid>
  );
}
