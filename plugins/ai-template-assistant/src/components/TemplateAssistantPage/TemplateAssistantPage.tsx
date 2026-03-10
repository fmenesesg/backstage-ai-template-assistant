import { useState, useCallback } from 'react';
import { makeStyles, Theme } from '@material-ui/core/styles';
import { Grid, Tab, Tabs, Box, Chip, Typography } from '@material-ui/core';
import {
  Header,
  Page,
  Content,
  HeaderLabel,
  SupportButton,
  InfoCard,
  EmptyState,
} from '@backstage/core-components';
import { TemplateAssistantChat } from '../TemplateAssistantChat';
import { TemplateDiffViewer } from '../TemplateDiffViewer';
import { TemplatePlayground } from '../TemplatePlayground';
import { ChatResponse } from '../../api/types';

const useStyles = makeStyles((theme: Theme) => ({
  gridContainer: {
    height: 'calc(100vh - 220px)',
    minHeight: 600,
  },
  chatPanel: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  previewPanel: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  tabContent: {
    flex: 1,
    overflow: 'hidden',
  },
  tabs: {
    borderBottom: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
    minHeight: 40,
    '& .MuiTab-root': {
      minHeight: 40,
      textTransform: 'none',
    },
  },
  modeIndicator: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 2),
    backgroundColor: theme.palette.background.paper,
    borderBottom: `1px solid ${theme.palette.divider}`,
    '& > *': {
      marginRight: theme.spacing(1),
    },
  },
  modeChip: {
    fontWeight: 500,
  },
  playgroundContainer: {
    height: '100%',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  emptyPlayground: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  if (value !== index) return null;

  return (
    <Box
      role="tabpanel"
      id={`template-tabpanel-${index}`}
      aria-labelledby={`template-tab-${index}`}
      height="100%"
    >
      {children}
    </Box>
  );
}

export function TemplateAssistantPage() {
  const classes = useStyles();
  const [existingTemplate, setExistingTemplate] = useState('');
  const [generatedTemplate, setGeneratedTemplate] = useState('');
  const [originalTemplate, setOriginalTemplate] = useState<string | undefined>();
  const [tabValue, setTabValue] = useState(0);

  const handleResponseReceived = useCallback((response: ChatResponse) => {
    setGeneratedTemplate(response.generatedTemplate);
    setOriginalTemplate(response.originalTemplate);

    if (response.originalTemplate) {
      setTabValue(1);
    }
  }, []);

  const handleExistingTemplateChange = useCallback((template: string) => {
    setExistingTemplate(template);
    setTabValue(0);
  }, []);

  const handleTabChange = useCallback((_event: React.ChangeEvent<{}>, newValue: number) => {
    setTabValue(newValue);
  }, []);

  const currentTemplate = generatedTemplate || existingTemplate;
  const hasGenerated = !!generatedTemplate;
  const hasExisting = !!existingTemplate;
  const hasDiff = !!(originalTemplate && generatedTemplate);

  const getViewMode = () => {
    if (hasGenerated) return 'Generated';
    if (hasExisting) return 'Selected';
    return 'Empty';
  };

  const getChipColor = (): 'primary' | 'default' => {
    if (hasGenerated) return 'primary';
    return 'default';
  };

  return (
    <Page themeId="tool">
      <Header
        title="AI Template Assistant"
        subtitle="Create and modify Backstage scaffolder templates using natural language"
      >
        <HeaderLabel label="Status" value="Beta" />
        <SupportButton>
          Describe the template you want to create and the AI will generate a valid
          Backstage scaffolder template. You can also select an existing template to modify it.
        </SupportButton>
      </Header>
      <Content>
        <Grid container spacing={3} className={classes.gridContainer}>
          <Grid item xs={12} md={5} className={classes.chatPanel}>
            <TemplateAssistantChat
              existingTemplate={existingTemplate}
              onExistingTemplateChange={handleExistingTemplateChange}
              onResponseReceived={handleResponseReceived}
            />
          </Grid>
          <Grid item xs={12} md={7} className={classes.previewPanel}>
            <Box className={classes.modeIndicator}>
              <Typography variant="body2" color="textSecondary">
                Template:
              </Typography>
              <Chip
                size="small"
                label={getViewMode()}
                color={getChipColor()}
                variant={hasGenerated || hasExisting ? 'default' : 'outlined'}
                className={classes.modeChip}
              />
              {hasDiff && (
                <Chip
                  size="small"
                  label="Has changes"
                  color="secondary"
                  variant="outlined"
                />
              )}
            </Box>

            <Tabs
              value={tabValue}
              onChange={handleTabChange}
              indicatorColor="primary"
              textColor="primary"
              className={classes.tabs}
              aria-label="Template view tabs"
            >
              <Tab
                label="Playground"
                id="template-tab-0"
                aria-controls="template-tabpanel-0"
              />
              <Tab
                label="Diff View"
                id="template-tab-1"
                aria-controls="template-tabpanel-1"
                disabled={!hasDiff}
              />
            </Tabs>

            <Box className={classes.tabContent}>
              <TabPanel value={tabValue} index={0}>
                <Box className={classes.playgroundContainer}>
                  {currentTemplate ? (
                    <TemplatePlayground templateYaml={currentTemplate} />
                  ) : (
                    <InfoCard title="Template Playground">
                      <Box className={classes.emptyPlayground}>
                        <EmptyState
                          missing="data"
                          title="No Template Loaded"
                          description="Select an existing template from the dropdown or describe what you need in the chat to generate a new template."
                        />
                      </Box>
                    </InfoCard>
                  )}
                </Box>
              </TabPanel>
              <TabPanel value={tabValue} index={1}>
                <TemplateDiffViewer
                  originalTemplate={originalTemplate}
                  generatedTemplate={generatedTemplate}
                />
              </TabPanel>
            </Box>
          </Grid>
        </Grid>
      </Content>
    </Page>
  );
}
