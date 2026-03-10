import { makeStyles, Theme } from '@material-ui/core/styles';
import {
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
} from '@material-ui/core';
import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import { EmptyState, Table, TableColumn } from '@backstage/core-components';
import { isCustomField } from './TemplateParser';
import { ParametersPreviewProps, ParameterProperty } from './types';

const useStyles = makeStyles((theme: Theme) => ({
  root: {
    width: '100%',
  },
  accordion: {
    marginBottom: theme.spacing(1),
    '&:before': {
      display: 'none',
    },
  },
  accordionSummary: {
    backgroundColor: theme.palette.background.default,
  },
  stepTitle: {
    fontWeight: 500,
    flex: 1,
  },
  stepDescription: {
    color: theme.palette.text.secondary,
    fontSize: '0.875rem',
  },
  fieldChip: {
    marginRight: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
    height: 20,
    fontSize: '0.7rem',
  },
  requiredChip: {
    backgroundColor: theme.palette.error.light,
    color: theme.palette.error.contrastText,
  },
  customFieldChip: {
    backgroundColor: theme.palette.info.light,
    color: theme.palette.info.contrastText,
  },
  propertyName: {
    fontFamily: 'monospace',
    fontWeight: 500,
  },
  propertyType: {
    fontFamily: 'monospace',
    color: theme.palette.text.secondary,
  },
  attributesCell: {
    display: 'flex',
    flexWrap: 'wrap',
  },
}));

interface FieldRow {
  name: string;
  type: string;
  description: string;
  isRequired: boolean;
  property: ParameterProperty;
}

export function ParametersPreview({ parameters }: ParametersPreviewProps) {
  const classes = useStyles();

  if (parameters.length === 0) {
    return (
      <EmptyState
        missing="data"
        title="No parameters defined"
        description="This template has no form parameters defined. Parameters allow users to provide input values when creating from this template."
      />
    );
  }

  const columns: TableColumn<FieldRow>[] = [
    {
      title: 'Field',
      field: 'name',
      render: row => <span className={classes.propertyName}>{row.name}</span>,
    },
    {
      title: 'Type',
      field: 'type',
      render: row => <span className={classes.propertyType}>{row.type}</span>,
    },
    {
      title: 'Description',
      field: 'description',
    },
    {
      title: 'Attributes',
      sorting: false,
      render: row => (
        <Box className={classes.attributesCell}>
          {row.isRequired && (
            <Chip
              size="small"
              label="required"
              className={`${classes.fieldChip} ${classes.requiredChip}`}
            />
          )}
          {isCustomField(row.property) && (
            <Chip
              size="small"
              label={row.property['ui:field']}
              className={`${classes.fieldChip} ${classes.customFieldChip}`}
            />
          )}
          {row.property.default !== undefined && (
            <Chip
              size="small"
              label={`default: ${JSON.stringify(row.property.default)}`}
              className={classes.fieldChip}
              variant="outlined"
            />
          )}
        </Box>
      ),
    },
  ];

  return (
    <Box className={classes.root}>
      {parameters.map((param, index) => {
        const tableData: FieldRow[] = Object.entries(param.properties).map(
          ([name, prop]) => ({
            name,
            type: prop.type || 'string',
            description: prop.title || prop.description || '-',
            isRequired: param.required?.includes(name) ?? false,
            property: prop,
          }),
        );

        return (
          <Accordion
            key={`param-${index}`}
            className={classes.accordion}
            defaultExpanded={index === 0}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              className={classes.accordionSummary}
              aria-controls={`param-${index}-content`}
              id={`param-${index}-header`}
            >
              <Box display="flex" alignItems="center" width="100%">
                <Typography className={classes.stepTitle}>
                  Step {index + 1}: {param.title}
                </Typography>
                <Chip
                  size="small"
                  label={`${Object.keys(param.properties).length} fields`}
                  variant="outlined"
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box width="100%">
                {param.description && (
                  <Typography className={classes.stepDescription} paragraph>
                    {param.description}
                  </Typography>
                )}
                <Table
                  options={{
                    search: false,
                    paging: false,
                    toolbar: false,
                    header: true,
                    padding: 'dense',
                  }}
                  columns={columns}
                  data={tableData}
                />
              </Box>
            </AccordionDetails>
          </Accordion>
        );
      })}
    </Box>
  );
}
