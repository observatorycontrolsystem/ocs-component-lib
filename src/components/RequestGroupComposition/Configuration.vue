<template>
  <form-panel
    v-if="!getFromObject(formConfig, ['configuration', 'panel', 'hide'], false)"
    :id="'configuration' + position.requestIndex + position.configurationIndex"
    :title="getFromObject(formConfig, ['configuration', 'panel', 'title'], 'Configuration')"
    :icon="getFromObject(formConfig, ['configuration', 'panel', 'icon'], 'fas fa-cogs')"
    :can-copy="getFromObject(formConfig, ['configuration', 'panel', 'canCopy'], true)"
    :can-remove="totalConfigs > 1"
    :errors="errors"
    :show="show"
    :index="index"
    :max-index="totalConfigs - 1"
    @remove="$emit('remove')"
    @copy="$emit('copy')"
    @show="show = $event"
  >
    <custom-alert v-for="error in errors.non_field_errors" :key="error" alert-class="danger" :dismissible="false">
      {{ error }}
    </custom-alert>
    <b-container class="p-0">
      <b-row>
        <b-col v-show="show" md="6">
          <slot name="configuration-help" :data="{ configuration: configuration, position: position }"></slot>
        </b-col>
        <b-col :md="show ? 6 : 12">
          <b-form>
            <custom-select
              v-model="selectedInstrumentCategory"
              field="instrument_category"
              :label="getFromObject(formConfig, ['configuration', 'instrument_category', 'label'], 'Instrument Category')"
              :desc="getFromObject(formConfig, ['configuration', 'instrument_category', 'desc'], '')"
              :hide="getFromObject(formConfig, ['configuration', 'instrument_category', 'hide'], false)"
              :options="instrumentCategoryOptions"
              :errors="{}"
              @change="onInstrumentCategoryChange"
            />
            <custom-select
              v-model="configuration.instrument_type"
              field="instrument_type"
              :label="getFromObject(formConfig, ['configuration', 'instrument_type', 'label'], 'Instrument')"
              :desc="getFromObject(formConfig, ['configuration', 'instrument_type', 'desc'], '')"
              :hide="getFromObject(formConfig, ['configuration', 'instrument_type', 'hide'], false)"
              :errors="errors.instrument_type"
              :options="availableInstrumentOptions"
              @change="onInstrumentTypeChange"
            />
            <custom-select
              v-model="configuration.guiding_config.mode"
              field="mode"
              :label="getFromObject(formConfig, ['guidingConfig', 'mode', 'label'], 'Guide Mode')"
              :desc="getFromObject(formConfig, ['guidingConfig', 'mode', 'desc'], '')"
              :hide="getFromObject(formConfig, ['guidingConfig', 'mode', 'hide'], false)"
              :errors="{}"
              :options="guideModeOptions"
              @input="update"
            >
              <b-input-group-append slot="inline-input" is-text>
                <b-form-checkbox
                  :id="'guiding-optional-' + position.requestIndex + '-' + position.configurationIndex"
                  v-model="configuration.guiding_config.optional"
                  name="guiding-optional"
                  :value="true"
                  :unchecked-value="false"
                  @input="update"
                >
                  Optional
                </b-form-checkbox>
              </b-input-group-append>
            </custom-select>
            <custom-select
              v-model="configuration.type"
              field="type"
              :label="getFromObject(formConfig, ['configuration', 'type', 'label'], 'Type')"
              :desc="getFromObject(formConfig, ['configuration', 'type', 'desc'], '')"
              :hide="getFromObject(formConfig, ['configuration', 'type', 'hide'], false)"
              :errors="errors.type"
              :options="configurationTypeOptions"
              @input="update"
            />
            <div v-if="configuration.type.includes('REPEAT')" class="repeatDuration">
              <custom-field
                v-model="configuration.repeat_duration"
                field="repeat_duration"
                :label="getFromObject(formConfig, ['configuration', 'repeat_duration', 'label'], 'Duration')"
                :desc="getFromObject(formConfig, ['configuration', 'repeat_duration', 'desc'], '')"
                :hide="getFromObject(formConfig, ['configuration', 'repeat_duration', 'hide'], false)"
                :errors="errors.repeat_duration"
                @input="update"
              >
                <b-input-group-append slot="inline-input">
                  <b-button :disabled="durationData.duration > 0 ? false : true" @click="configurationFillDuration">
                    Fill
                  </b-button>
                </b-input-group-append>
              </custom-field>
            </div>
            <custom-select
              v-if="acquireModeOptions.length > 1 && configurationTypesForceAcquisitionOff.indexOf(configuration.type) < 0"
              v-model="configuration.acquisition_config.mode"
              field="mode"
              :label="getFromObject(formConfig, ['acquisitionConfig', 'mode', 'label'], 'Acquire Mode')"
              :desc="getFromObject(formConfig, ['acquisitionConfig', 'mode', 'desc'], '')"
              :hide="getFromObject(formConfig, ['acquisitionConfig', 'mode', 'hide'], false)"
              :errors="{}"
              :options="acquireModeOptions"
              @input="update"
            />
            <custom-field
              v-for="field in requiredAcquireModeFields"
              :key="field"
              v-model="configuration.acquisition_config.extra_params[field]"
              :field="field"
              :label="getFromObject(formConfig, ['acquisitionConfig', field, 'label'], field)"
              :desc="getFromObject(formConfig, ['acquisitionConfig', field, 'desc'], '')"
              :hide="getFromObject(formConfig, ['acquisitionConfig', field, 'hide'], false)"
              :errors="null"
              @input="updateAcquisitionConfigExtraParam($event, field)"
            />
            <!-- Begin dither fields -->
            <custom-select
              v-model="dither.pattern"
              :options="ditherPatternOptions"
              field="dither-pattern"
              :label="getFromObject(formConfig, ['configuration', 'dither', 'label'], 'Dither')"
              :desc="
                getFromObject(
                  formConfig,
                  ['configuration', 'dither', 'desc'],
                  `Optionally select a dither pattern. After selecting a pattern, clicking the 'Generate Dither' button
                  will generate and display the dither pattern which can then be either accepted or rejected. If accepted, the
                  configuration will be updated to include dither offsets.`
                )
              "
              :hide="getFromObject(formConfig, ['configuration', 'dither', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="{}"
            />
            <custom-field
              v-if="dither.pattern === 'line' || dither.pattern === 'spiral'"
              v-model="dither.parameters.numPoints"
              field="dither-num-points"
              :label="getFromObject(formConfig, ['configuration', 'dither_num_points', 'label'], 'Number of Points')"
              :desc="getFromObject(formConfig, ['configuration', 'dither_num_points', 'desc'], 'Number of points in the pattern')"
              :hide="getFromObject(formConfig, ['configuration', 'dither_num_points', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="null"
            />
            <custom-field
              v-if="dither.pattern === 'line' || dither.pattern === 'grid' || dither.pattern === 'spiral'"
              v-model="dither.parameters.pointSpacing"
              field="dither-point-spacing"
              :label="getFromObject(formConfig, ['configuration', 'dither_point_spacing', 'label'], 'Point Spacing')"
              :desc="
                getFromObject(
                  formConfig,
                  ['configuration', 'dither_point_spacing', 'desc'],
                  'Declination / vertical spacing between offsets in the dither pattern'
                )
              "
              :hide="getFromObject(formConfig, ['configuration', 'dither_point_spacing', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="null"
            />
            <custom-field
              v-if="dither.pattern === 'grid'"
              v-model="dither.parameters.lineSpacing"
              field="dither-line-spacing"
              :label="getFromObject(formConfig, ['configuration', 'dither_line_spacing', 'label'], 'Line Spacing')"
              :desc="
                getFromObject(
                  formConfig,
                  ['configuration', 'dither_line_spacing', 'desc'],
                  'Right ascension / horizontal spacing between offsets in the dither pattern'
                )
              "
              :hide="getFromObject(formConfig, ['configuration', 'dither_line_spacing', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="null"
            />
            <custom-field
              v-if="dither.pattern === 'line' || dither.pattern === 'grid'"
              v-model="dither.parameters.orientation"
              field="dither-orientation"
              :label="getFromObject(formConfig, ['configuration', 'dither_orientation', 'label'], 'Orientation')"
              :desc="
                getFromObject(
                  formConfig,
                  ['configuration', 'dither_orientation', 'desc'],
                  'Angular rotation of the pattern in degrees measured clockwise East (Right ascension) of North (Declination)'
                )
              "
              :hide="getFromObject(formConfig, ['configuration', 'dither_orientation', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="null"
            />
            <custom-field
              v-if="dither.pattern === 'grid'"
              v-model="dither.parameters.numRows"
              field="dither-num-rows"
              :label="getFromObject(formConfig, ['configuration', 'dither_num_rows', 'label'], 'Number of Rows')"
              :desc="
                getFromObject(
                  formConfig,
                  ['configuration', 'dither_num_rows', 'desc'],
                  'Number of offsets in the grid in the Right ascension / horizontal direction'
                )
              "
              :hide="getFromObject(formConfig, ['configuration', 'dither_num_rows', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="null"
            />
            <custom-field
              v-if="dither.pattern === 'grid'"
              v-model="dither.parameters.numColumns"
              field="dither-num-columns"
              :label="getFromObject(formConfig, ['configuration', 'dither_num_columns', 'label'], 'Number of Columns')"
              :desc="
                getFromObject(
                  formConfig,
                  ['configuration', 'dither_num_columns', 'desc'],
                  'Number of offsets in the grid in the Declination / vertical direction'
                )
              "
              :hide="getFromObject(formConfig, ['configuration', 'dither_num_columns', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="null"
            />
            <custom-select
              v-if="dither.pattern === 'grid' || dither.pattern === 'line'"
              v-model="dither.parameters.center"
              :options="dither.centerOptions"
              field="dither-center"
              :label="getFromObject(formConfig, ['configuration', 'dither_center', 'label'], 'Center')"
              :desc="
                getFromObject(
                  formConfig,
                  ['configuration', 'dither_center', 'desc'],
                  'If True, the pattern is centered on the initial target. If False, the pattern begins at the initial target'
                )
              "
              :hide="getFromObject(formConfig, ['configuration', 'dither_center', 'hide'], !ditheringIsAllowed)"
              hide-when-collapsed
              :errors="null"
            />
            <b-form-group
              v-show="ditheringIsAllowed && dither.pattern !== 'none' && show"
              label-size="sm"
              label-align-sm="right"
              label-cols-sm="4"
              label=""
              label-for="dither-button"
            >
              <b-button
                :id="'dither-button-' + position.requestIndex + position.configurationIndex"
                block
                variant="outline-primary"
                @click="generateDitherPattern"
              >
                Generate Dither
              </b-button>
            </b-form-group>
            <custom-modal
              :show="expansion.showModal"
              header="Generated Dither Pattern"
              :show-accept="expansion.expanded.length > 0"
              @close="cancelExpansion"
              @submit="acceptExpansionForKeyOnObject(configuration, 'instrument_configs', { addExtraInfo: true })"
            >
              <data-loader
                :data-loaded="expansion.status.loaded"
                :data-not-found="expansion.status.notFound"
                :data-load-error="expansion.status.error"
                not-found-message="There are no points in the generated dither pattern. Please update your dither parameters and try again."
              >
                <template #data-load-error>
                  <p>Unable to generate dither pattern</p>
                  <ul class="pl-5">
                    <li v-for="errorMsg in getExpansionErrors()" :key="errorMsg" class="text-danger">{{ errorMsg }}</li>
                  </ul>
                </template>
                <dither-pattern-plot
                  plot-id="dither-plot"
                  :offsets="ditherPatternOffsets"
                  :center-ra="configuration.target.ra | toNumber"
                  :center-dec="configuration.target.dec | toNumber"
                  :instrument-field-of-view-degrees="instrumentInfo.fieldOfViewDegrees"
                  :instrument-arc-sec-per-pixel="instrumentInfo.arcSecPerPixel"
                  :instrument-type="configuration.instrument_type"
                  :is-sidereal-target="configuration.target.type === 'ICRS'"
                  :pattern-type="dither.pattern"
                  show-help
                >
                  <template #help>
                    <p>
                      This is your generated <em>{{ dither.pattern }}</em> dither pattern. Click <em>Ok</em> to accept the pattern and
                      <em>Cancel</em> to reject it and start over.
                    </p>
                    <p>
                      Calculated dither offsets using input parameters <em>{{ getDitherParameters(true) | objAsString }}</em>
                    </p>
                    <div class="dither-offset-table">
                      <b-table-lite :items="ditherPatternOffsets" :fields="dither.fields" small></b-table-lite>
                    </div>
                    <p class="float-right px-3 mt-1 mb-4 font-weight-bolder">{{ ditherPatternOffsets.length }} offsets</p>
                    <br />
                  </template>
                </dither-pattern-plot>
              </data-loader>
            </custom-modal>
            <!-- End dither fields -->
            <extra-params-fields
              :extra-params.sync="configuration.extra_params"
              :validation-schema="extraParamsValidationSchema"
              :errors="getFromObject(errors, 'extra_params', {})"
              :parent-show="show"
              @extraparamsupdate="update"
            >
            </extra-params-fields>
          </b-form>
        </b-col>
      </b-row>
    </b-container>
    <instrument-config-panel
      v-for="(instrumentConfig, idx) in configuration.instrument_configs"
      :key="getInstConfigKey(instrumentConfig)"
      :show="show"
      :parent-show="show"
      :index="idx"
      :total-inst-configs="configuration.instrument_configs.length"
      :configuration-index="index"
      :request-index="requestIndex"
      :instrument-config="instrumentConfig"
      :selected-instrument="configuration.instrument_type"
      :available-instruments="availableInstruments"
      :dithering-is-allowed="ditheringIsAllowed"
      :errors="getFromObject(errors, ['instrument_configs', idx], {})"
      :form-config="formConfig"
      @remove="removeInstrumentConfiguration(idx)"
      @copy="addInstrumentConfiguration(idx)"
      @instrumentconfigupdate="instumentConfigurationUpdated"
    >
      <template #instrument-config-help="data">
        <slot name="instrument-config-help" :data="data.data"></slot>
      </template>
      <template #instrument-config-form="data">
        <slot name="instrument-config-form" :data="data.data" :update="data.update"></slot>
      </template>
    </instrument-config-panel>
    <target
      :target="configuration.target"
      :configuration-index="index"
      :request-index="requestIndex"
      :parent-show="show"
      :errors="getFromObject(errors, 'target', {})"
      :form-config="formConfig"
      @target-updated="targetUpdated"
    >
      <template #target-help="data">
        <slot name="target-help" :data="data.data"></slot>
      </template>
      <template #target-name-field="data">
        <slot name="target-name-field" :data="data.data" :update="data.update"></slot>
      </template>
      <template #target-fields-footer="data">
        <slot name="target-fields-footer" :data="data.data" :update="data.update"></slot>
      </template>
    </target>
    <constraints-panel
      :configuration-index="index"
      :request-index="requestIndex"
      :constraints="configuration.constraints"
      :parent-show="show"
      :form-config="formConfig"
      :available-seeing-options="availableSeeingOptions"
      :errors="getFromObject(errors, 'constraints', {})"
      @constraints-update="constraintsUpdated"
    >
      <template #constraints-help="data">
        <slot name="constraints-help" :data="data.data"></slot>
      </template>
      <template #constraints-form="data">
        <slot name="constraints-form" :data="data.data" :update="data.update"></slot>
      </template>
    </constraints-panel>
  </form-panel>
</template>
<script>
import _ from 'lodash';
import { inject } from '@vue/composition-api';

import FormPanel from '@/components/RequestGroupComposition/FormPanel.vue';
import CustomAlert from '@/components/RequestGroupComposition/CustomAlert.vue';
import CustomField from '@/components/RequestGroupComposition/CustomField.vue';
import CustomModal from '@/components/RequestGroupComposition/CustomModal.vue';
import CustomSelect from '@/components/RequestGroupComposition/CustomSelect.vue';
import InstrumentConfigPanel from '@/components/RequestGroupComposition/InstrumentConfigPanel.vue';
import ConstraintsPanel from '@/components/RequestGroupComposition/ConstraintsPanel.vue';
import Target from '@/components/RequestGroupComposition/Target.vue';
import DitherPatternPlot from '@/components/Plots/DitherPatternPlot.vue';
import DataLoader from '@/components/Util/DataLoader.vue';
import ExtraParamsFields from '@/components/RequestGroupComposition/ExtraParamsFields.vue';
import { collapseMixin } from '@/mixins/collapseMixins.js';
import { getFromObject, objAsString } from '@/util';
import requestExpansionWithModalConfirm from '@/composables/requestExpansionWithModalConfirm.js';

export default {
  name: 'Configuration',
  components: {
    DataLoader,
    CustomField,
    CustomSelect,
    CustomModal,
    FormPanel,
    CustomAlert,
    InstrumentConfigPanel,
    DitherPatternPlot,
    ExtraParamsFields,
    ConstraintsPanel,
    Target
  },
  filters: {
    toNumber(value) {
      return Number(value);
    },
    objAsString(value) {
      return objAsString(value);
    }
  },
  mixins: [collapseMixin],
  props: {
    configuration: {
      type: Object,
      required: true
    },
    index: {
      type: Number,
      required: true
    },
    totalConfigs: {
      type: Number,
      required: true
    },
    requestIndex: {
      type: Number,
      required: true
    },
    errors: {
      type: Object,
      required: true
    },
    availableInstruments: {
      type: Object,
      required: true
    },
    observationPortalApiBaseUrl: {
      type: String,
      required: true
    },
    parentShow: {
      type: Boolean
    },
    initialShow: {
      type: Boolean,
      default: true
    },
    durationData: {
      type: Object,
      required: true
    },
    instrumentCategoryToName: {
      type: Object,
      default: () => {
        return {};
      }
    },
    formConfig: {
      type: Object,
      default: () => {
        return {};
      }
    },
    availableSeeingOptions: {
      type: Array,
      default: () => {
        return [];
      }
    }
  },
  data: function() {
    return {
      show: this.initialShow,
      selectedInstrumentCategory: this.getInstrumentCategory(),
      position: {
        requestIndex: this.requestIndex,
        configurationIndex: this.index
      },
      dither: {
        fields: [
          { key: 'ra', label: 'Right ascension offset (arcsec)' },
          { key: 'dec', label: 'Declination offset (arcsec)' },
          { key: 'exposure_time', label: 'Exposure Time (s)' },
          {
            key: 'optical_elements',
            label: 'Optical Elements',
            formatter: value => {
              return objAsString(value);
            }
          }
        ],
        pattern: _.get(this.ditherPatternOptions, [0, 'value'], 'none'),
        centerOptions: [
          { text: 'True', value: true },
          { text: 'False', value: false }
        ],
        parameters: {
          numPoints: 3,
          pointSpacing: 1,
          lineSpacing: 1,
          orientation: 0,
          center: false,
          numRows: 3,
          numColumns: 3
        }
      }
    };
  },
  setup: function() {
    const ditherPatternOptions = inject('ditherPatternOptions');
    const ditheringAllowed = inject('ditheringAllowed');
    const instConfigKeys = new WeakMap();
    let nextInstConfigKey = 0;
    const {
      expansion,
      acceptExpansionForKeyOnObject,
      cancelExpansion,
      checkReadyToGenerateExpansion,
      generateExpansion,
      getExpansionErrors
    } = requestExpansionWithModalConfirm();
    return {
      expansion,
      acceptExpansionForKeyOnObject,
      cancelExpansion,
      checkReadyToGenerateExpansion,
      generateExpansion,
      getExpansionErrors,
      ditherPatternOptions,
      ditheringAllowed,
      instConfigKeys,
      nextInstConfigKey
    };
  },
  computed: {
    configurationTypesForceAcquisitionOff: function() {
      let forceOffTypes = new Set();
      let configurationTypes = _.get(this.availableInstruments, [this.configuration.instrument_type, 'configuration_types'], {});
      for (let configurationType in configurationTypes) {
        if (configurationTypes[configurationType].force_acquisition_off) {
          forceOffTypes.add(configurationTypes[configurationType].code);
        }
      }
      return [...forceOffTypes];
    },
    instrumentCategoryOptions: function() {
      let optionsSet = new Set();
      let optionsArray = [];
      for (let ai in this.availableInstruments) {
        optionsSet.add(this.availableInstruments[ai].type);
      }
      optionsSet.forEach(value => {
        if (value in this.instrumentCategoryToName) {
          optionsArray.push({ value: value, text: this.instrumentCategoryToName[value] });
        } else {
          optionsArray.push({ value: value, text: value });
        }
      });
      return _.sortBy(optionsArray, 'text');
    },
    availableInstrumentOptions: function() {
      let options = [];
      for (let ai in this.availableInstruments) {
        if (this.availableInstruments[ai].type === this.selectedInstrumentCategory) {
          options.push({ value: ai, text: this.availableInstruments[ai].name });
        }
      }
      this.update();
      return _.sortBy(options, 'text');
    },
    configurationTypeOptions: function() {
      let options = [];
      let configurationTypes = _.get(this.availableInstruments, [this.configuration.instrument_type, 'configuration_types'], {});
      for (let configurationType in configurationTypes) {
        if (configurationTypes[configurationType].schedulable) {
          options.push({ value: configurationTypes[configurationType].code, text: configurationTypes[configurationType].name });
        }
      }
      return _.sortBy(options, 'text');
    },
    acquireModeOptions: function() {
      let options = [];
      if (this.availableInstruments[this.configuration.instrument_type]) {
        let requiredModeFields = [];
        let modes = _.get(this.availableInstruments, [this.configuration.instrument_type, 'modes', 'acquisition', 'modes'], []);
        let defaultMode = _.get(this.availableInstruments, [this.configuration.instrument_type, 'modes', 'acquisition', 'default'], '');
        for (let i in modes) {
          requiredModeFields = [];
          if ('extra_params' in modes[i].validation_schema) {
            for (let j in modes[i].validation_schema.extra_params.schema) {
              requiredModeFields.push(j);
            }
          }
          options.push({
            value: modes[i].code,
            text: modes[i].name,
            requiredFields: requiredModeFields,
            default: modes[i].code === defaultMode
          });
        }
      }
      return _.sortBy(options, 'text');
    },
    requiredAcquireModeFields: function() {
      for (let i in this.acquireModeOptions) {
        if (this.acquireModeOptions[i].value === this.configuration.acquisition_config.mode) {
          return this.acquireModeOptions[i].requiredFields;
        }
      }
      return [];
    },
    guideModeOptions: function() {
      let options = [];
      if (this.configuration.instrument_type in this.availableInstruments) {
        let modes = _.get(this.availableInstruments, [this.configuration.instrument_type, 'modes', 'guiding', 'modes'], []);
        let defaultMode = _.get(this.availableInstruments, [this.configuration.instrument_type, 'modes', 'guiding', 'default'], '');
        for (let mode of modes) {
          if (mode.schedulable) {
            options.push({
              value: mode.code,
              text: mode.name,
              default: mode.code === defaultMode
            });
          }
        }
      }
      return _.sortBy(options, 'text');
    },
    extraParamsValidationSchema: function() {
      return _.get(this.availableInstruments, [this.configuration.instrument_type, 'validation_schema', 'extra_params'], {});
    },
    ditheringIsAllowed: function() {
      return this.ditheringAllowed(this.configuration, this.requestIndex, this.index);
    },
    ditherPatternOffsets: function() {
      let offsets = [];
      for (let instrumentConfig of this.expansion.expanded) {
        offsets.push({
          ra: instrumentConfig.extra_params.offset_ra,
          dec: instrumentConfig.extra_params.offset_dec,
          exposure_time: instrumentConfig.exposure_time,
          optical_elements: instrumentConfig.optical_elements
        });
      }
      return offsets;
    },
    instrumentInfo: function() {
      let cameraTypeInfo = _.get(this.availableInstruments, [this.configuration.instrument_type, 'camera_type']);
      return {
        fieldOfViewDegrees: _.get(cameraTypeInfo, 'science_field_of_view', 0) / 60,
        arcSecPerPixel: _.get(cameraTypeInfo, 'pixel_scale', 0)
      };
    }
  },
  watch: {
    instrumentCategoryOptions: function(options) {
      if (!this.isAvailableOption(this.selectedInstrumentCategory, options)) {
        this.selectedInstrumentCategory = this.getInstrumentCategory(options);
      }
    },
    availableInstrumentOptions: function(options) {
      // Only set the instrument type if it is not already set to something because if the initial value is not in the list of
      // available instruments, it is preferable to let the form display an error message and let the user update the instrument.
      // For example if a user is loading in a draft with an old instrument, it is more clear for them to be told that their old
      // instrument is no longer valid, and to update it.
      if (this.configuration.instrument_type === '') {
        this.configuration.instrument_type = _.get(options, [0, 'value'], '');
      }
    },
    configurationTypeOptions: function(options) {
      if (this.configuration.type === '') {
        this.configuration.type = _.get(options, [this.defaultConfigurationTypeIndex(), 'value'], '');
      }
    },
    guideModeOptions: function(options) {
      // Set to default mode if there is one, otherwise leave the mode set as it is if it is a valid
      // mode, or set it to the first option
      let defaultOptionMode;
      for (let option of options) {
        if (option.default) {
          defaultOptionMode = option.value;
        }
      }
      if (defaultOptionMode) {
        this.configuration.guiding_config.mode = defaultOptionMode;
      } else if (!this.isAvailableOption(this.configuration.guiding_config.mode, options)) {
        this.configuration.guiding_config.mode = _.get(options, [0, 'value'], '');
      }
    },
    'configuration.instrument_type': function(newInstrumentType, oldInstrumentType) {
      if (oldInstrumentType !== newInstrumentType) {
        this.configureAcquisitionConfig({ changed: false, newValue: this.configuration.type, oldValue: this.configuration.type });
        this.configureGuidingConfig();
        this.update();
      }
      this.$emit('instrument-type-updated', { new: newInstrumentType, old: oldInstrumentType });
    },
    'configuration.acquisition_config.mode': function(newValue, oldValue) {
      if (oldValue !== 'OFF' && newValue !== 'OFF') {
        this.configuration.acquisition_config.extra_params = {};
        this.update();
      }
    },
    'configuration.type': function(newValue, oldValue) {
      this.configureAcquisitionConfig({ changed: true, newValue: newValue, oldValue: oldValue });
      if (!newValue.includes('REPEAT')) {
        this.configuration.repeat_duration = undefined;
      }
    }
  },
  created: function() {
    if (this.configuration.acquisition_config.mode === '') {
      this.configureAcquisitionConfig({ changed: false, newValue: this.configuration.type, oldValue: this.configuration.type });
    }
    if (this.configuration.guiding_config.mode === '') {
      this.configureGuidingConfig();
    }
  },
  methods: {
    getFromObject(obj, path, defaultValue) {
      return getFromObject(obj, path, defaultValue);
    },
    getInstConfigKey: function(component) {
      if (!this.instConfigKeys.has(component)) {
        this.nextInstConfigKey += 1;
        this.instConfigKeys.set(component, 'instrumentConfig' + this.nextInstConfigKey);
      }
      return this.instConfigKeys.get(component);
    },
    defaultConfigurationTypeIndex: function() {
      let defaultConfigurationType = _.get(this.availableInstruments, [this.configuration.instrument_type, 'default_configuration_type'], '');
      let options = this.configurationTypeOptions;
      let defaultIndex = 0;
      options.forEach(function(configurationType, i) {
        if (configurationType.value === defaultConfigurationType) {
          defaultIndex = i;
        }
      });
      return defaultIndex;
    },
    onInstrumentCategoryChange: function() {
      this.configuration.instrument_type = _.get(this.availableInstrumentOptions, [0, 'value'], '');
      this.configuration.type = _.get(this.configurationTypeOptions, [this.defaultConfigurationTypeIndex(), 'value'], '');
      this.update();
    },
    onInstrumentTypeChange: function() {
      this.configuration.type = _.get(this.configurationTypeOptions, [this.defaultConfigurationTypeIndex(), 'value'], '');
      this.update();
    },
    getConfigurationTypeToInstrumentCategoriesArray: function() {
      let result = {};
      for (let instrument in this.availableInstruments) {
        let category = this.availableInstruments[instrument].type;
        for (let configType in this.availableInstruments[instrument].configuration_types) {
          if (!result[configType]) {
            result[configType] = new Set();
          }
          result[configType].add(category);
        }
      }
      return result;
    },
    getInstrumentCategory: function(options) {
      options = options || [];
      let category;
      let configurationTypeToInstrumentCategoriesArray = this.getConfigurationTypeToInstrumentCategoriesArray();
      if (this.configuration.instrument_type && this.availableInstruments[this.configuration.instrument_type]) {
        // If an instrument type is set, set to that instrument type's category.
        category = _.get(this.availableInstruments, [this.configuration.instrument_type, 'type'], '');
      } else if (
        this.configuration.type &&
        configurationTypeToInstrumentCategoriesArray[this.configuration.type] &&
        configurationTypeToInstrumentCategoriesArray[this.configuration.type].size === 1
      ) {
        // If a configuration type is set, check if there's only a single instrument category associated with that
        // configuration type, and if there is, set that.
        category = [...configurationTypeToInstrumentCategoriesArray[this.configuration.type]][0];
      } else {
        // If the other checks failed, set the first option.
        category = _.get(options, [0, 'value'], '');
      }
      return category;
    },
    isAvailableOption: function(selectedValue, availableOptions) {
      // Return whether the selectedValue is present in the availableOptions, which are options for a select field
      for (let option of availableOptions) {
        if (option.value === selectedValue) {
          return true;
        }
      }
      return false;
    },
    update: function(data) {
      this.$emit('configuration-updated', data);
    },
    updateAcquisitionConfigExtraParam: function(value, field) {
      if (value === '') {
        // Remove the field if an empty value is entered because the validation
        // for required extra params only check if the field exists
        this.configuration.acquisition_config.extra_params[field] = undefined;
      }
      this.update();
    },
    configurationFillDuration: function() {
      this.$emit('configuration-fill-duration', this.index);
    },
    constraintsUpdated: function() {
      this.update();
    },
    targetUpdated: function(data) {
      this.update(data);
    },
    removeInstrumentConfiguration: function(idx) {
      this.configuration.instrument_configs.splice(idx, 1);
      this.update();
    },
    addInstrumentConfiguration: function(idx) {
      let newInstrumentConfiguration = JSON.parse(JSON.stringify(this.configuration.instrument_configs[idx]));
      this.configuration.instrument_configs.push(newInstrumentConfiguration);
      this.update();
    },
    instumentConfigurationUpdated: function() {
      this.update();
    },
    acquisitionModeIsAvailable: function(acquisitionMode, acquisitionExtraParams) {
      // In order for a mode to be available, its code as well as any extra params must match
      let modeMatches;
      for (let amo in this.acquireModeOptions) {
        if (acquisitionMode === this.acquireModeOptions[amo].value) {
          modeMatches = true;
          for (let aep in acquisitionExtraParams) {
            if (this.acquireModeOptions[amo].requiredFields.indexOf(aep) < 0) {
              modeMatches = false;
            }
          }
          if (modeMatches) {
            return true;
          }
        }
      }
      return false;
    },
    setAcquireFields: function() {
      let defaultMode = _.get(this.availableInstruments, [this.configuration.instrument_type, 'modes', 'acquisition', 'default'], '');
      if (defaultMode) {
        this.configuration.acquisition_config.mode = defaultMode;
        this.configuration.acquisition_config.extra_params = {};
      } else if (!this.acquisitionModeIsAvailable(this.configuration.acquisition_config.mode, this.configuration.acquisition_config.extra_params)) {
        // The mode that is already set does not work, set to the first available option
        this.configuration.acquisition_config.mode = _.get(this.acquireModeOptions, [0, 'value'], '');
        this.configuration.acquisition_config.extra_params = {};
      }
      this.update();
    },
    setGuideFields: function() {
      let defaultMode = _.get(this.availableInstruments, [this.configuration.instrument_type, 'modes', 'guiding', 'default'], '');
      if (defaultMode) {
        this.configuration.guiding_config.mode = defaultMode;
      } else if (!this.isAvailableOption(this.configuration.guiding_config.mode, this.guideModeOptions)) {
        // The mode that is set does not work, set it to the first available option
        this.configuration.guiding_config.mode = _.get(this.guideModeOptions, [0, 'value'], '');
      }
      this.update();
    },
    turnOffAcquisition: function() {
      this.configuration.acquisition_config.mode = 'OFF';
      this.configuration.acquisition_config.extra_params = {};
      this.update();
    },
    configureAcquisitionConfig: function(configurationType) {
      configurationType = configurationType || { changed: false, newValue: '', oldValue: '' };
      let oldConfigurationTypeIsForceOff = this.configurationTypesForceAcquisitionOff.indexOf(configurationType.oldValue) > -1;
      let newConfigurationTypeIsForceOff = this.configurationTypesForceAcquisitionOff.indexOf(configurationType.newValue) > -1;
      if (this.acquireModeOptions.length < 1) {
        // This case can happen for instruments that only have OFF as an acquisition mode, but
        // that mode is not set in ConfigDB.
        this.turnOffAcquisition();
      } else if (newConfigurationTypeIsForceOff) {
        this.turnOffAcquisition();
      } else if (configurationType.changed && !oldConfigurationTypeIsForceOff) {
        // The configuration type changed from something that was not force off, so leave the
        // acquisition settings as is. If the configuration type had changed from a type that was
        // force acquisition off, then the acquire fields would need to be reset, which happens in the else block.
        return;
      } else {
        this.setAcquireFields();
      }
    },
    configureGuidingConfig: function() {
      this.setGuideFields();
    },
    getDitherParameters: function(simple) {
      let parameters = {};
      if (this.dither.pattern === 'line') {
        parameters = {
          num_points: this.dither.parameters.numPoints,
          point_spacing: this.dither.parameters.pointSpacing,
          orientation: this.dither.parameters.orientation,
          center: this.dither.parameters.center
        };
      } else if (this.dither.pattern === 'grid') {
        parameters = {
          num_rows: this.dither.parameters.numRows,
          num_columns: this.dither.parameters.numColumns,
          point_spacing: this.dither.parameters.pointSpacing,
          line_spacing: this.dither.parameters.lineSpacing,
          orientation: this.dither.parameters.orientation,
          center: this.dither.parameters.center
        };
      } else if (this.dither.pattern === 'spiral') {
        parameters = {
          num_points: this.dither.parameters.numPoints,
          point_spacing: this.dither.parameters.pointSpacing
        };
      }
      if (!simple) {
        parameters.configuration = this.configuration;
        parameters.pattern = this.dither.pattern;
      }
      return parameters;
    },
    generateDitherPattern: function() {
      if (
        this.checkReadyToGenerateExpansion('Please make sure your configuration is valid before generating a dither pattern for it', () => {
          return !_.isEmpty(this.errors);
        })
      ) {
        this.generateExpansion(
          `${this.observationPortalApiBaseUrl}/api/configurations/dither/`,
          this.getDitherParameters(false),
          response => {
            return response.instrument_configs;
          },
          { saveExtraInfo: true }
        );
      }
    }
  }
};
</script>
<style scoped>
.dither-offset-table {
  max-height: 200px;
  overflow-y: scroll;
}
</style>
